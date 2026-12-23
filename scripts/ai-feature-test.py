"""Live test of the AI score suggestions: apps/ml + apps/api + a local Ollama model.

    memguard run -- uv run --python 3.12 --with-requirements apps/api/requirements.txt \
        --with-requirements apps/ml/requirements.txt --with httpx \
        python scripts/ai-feature-test.py moondream OUT_DIR

Uses a throwaway data folder inside OUT_DIR and the demo photos. Nothing leaves this machine.
"""

import io, json, os, sqlite3, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import httpx
from PIL import Image

sys.path.insert(0, str(Path.home() / "Documents/Other-AI-stuff/3-kaggle/kaggle-ops-vkm/templates/harness"))
ROOT = Path(__file__).resolve().parents[1]
MODEL, OUT = sys.argv[1], Path(sys.argv[2]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("RUNLOG_DIR", str(OUT))
os.environ.setdefault("RUNLOG_EVERY", "20")
try:
    from runlog import get_logger, progress  # noqa: E402
except ImportError:  # plain logging where the shared helper is not installed
    import logging

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    get_logger = logging.getLogger

    def progress(items, *_, **__):
        return items

log = get_logger("aitest")
DATA = OUT / "data"
RESULTS = OUT / "calls.jsonl"
ML, API = 8801, 8802
procs = []


def memory_ok():
    return subprocess.run(["memguard", "check"], capture_output=True).returncode == 0


def start(app, cwd, port, env):
    p = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", app, "--port", str(port), "--log-level", "warning"],
        cwd=ROOT / cwd, env={**os.environ, **env},
        stdout=open(OUT / f"server-{port}.log", "a"), stderr=subprocess.STDOUT)
    procs.append(p)
    path = "/api/health" if app.startswith("app.") else "/health"
    for _ in range(60):
        try:
            if httpx.get(f"http://127.0.0.1:{port}{path}").status_code == 200:
                return p
        except httpx.HTTPError:
            time.sleep(0.5)
    raise SystemExit(f"service on {port} did not start")


def stop(p):
    p.terminate()
    p.wait(10)
    procs.remove(p)


def services(ollama=None):
    env = {"OLLAMA_MODEL": MODEL}
    if ollama:
        env["OLLAMA_URL"] = ollama
    ml = start("main:app", "apps/ml", ML, env)
    api = start("app.main:app", "apps/api", API, {"DATA_DIR": str(DATA), "ML_URL": f"http://127.0.0.1:{ML}"})
    return ml, api


def client():
    c = httpx.Client(base_url=f"http://127.0.0.1:{API}", timeout=120)
    who = {"email": "ai-test@example.test", "password": "local-test-only-1"}
    if c.post("/api/auth/register", json=who).status_code == 409:
        c.post("/api/auth/login", json=who).raise_for_status()
    return c


def upload(c, pid, zone, image_bytes, scores, date="2026-12-01"):
    meta = {"id": pid, "date": date, "zone": zone, "context": "other", "scores": scores}
    if scores:
        meta["scoreSource"] = "human"
    r = c.post("/api/photos", data={"meta": json.dumps(meta)}, files={"file": ("p.jpg", image_bytes, "image/jpeg")})
    if r.status_code not in (201, 409):
        raise SystemExit(f"upload {pid}: {r.status_code} {r.text}")


def call(c, key, pid):
    if not memory_ok():
        log.error("memory at 80%%: stopping")
        raise SystemExit(3)
    t = time.monotonic()
    r = c.post(f"/api/photos/{pid}/suggest")
    row = {"key": key, "photo": pid, "http": r.status_code, "seconds": round(time.monotonic() - t, 2),
           "scores": r.json().get("scores") if r.status_code == 200 else None,
           "detail": None if r.status_code == 200 else r.json().get("detail")}
    with RESULTS.open("a") as f:
        f.write(json.dumps(row) + "\n")
    return row


def stored(c):
    return {p["id"]: (p.get("scores"), p.get("scoreSource")) for p in c.get("/api/photos").json()}


def main():
    seed = json.loads((ROOT / "src/storage/syntheticSeed.json").read_text())
    photos = [p for who in seed.values() for p in who["photoEntries"]]
    buf = io.BytesIO()
    Image.new("RGB", (600, 800), (128, 128, 128)).save(buf, "JPEG")
    grey = buf.getvalue()
    read = lambda p: (ROOT / "public" / p["imageDataUrl"].lstrip("/")).read_bytes()

    ml, api = services()
    c = client()
    for p in photos:
        upload(c, p["id"], p["zone"], read(p), p["scores"], p["date"])
    face = next(p for p in photos if p["zone"] == "face")
    arm = next(p for p in photos if p["zone"] == "biceps")
    controls = {f"grey-{z}": (z, grey) for z in ("abs", "biceps", "full_body", "face")}
    controls["wrong-biceps-gets-face"] = ("biceps", read(face))
    controls["wrong-face-gets-arm"] = ("face", read(arm))
    for name, (zone, img) in controls.items():
        upload(c, name, zone, img, {})

    before = stored(c)
    done = {json.loads(l)["key"] for l in RESULTS.read_text().splitlines()} if RESULTS.exists() else set()
    plan = [(f"main:{p['id']}", p["id"]) for p in photos]
    repeat = [p["id"] for p in photos if p["id"].endswith(("m01", "m10"))][:8:1]
    plan += [(f"repeat{i}:{pid}", pid) for i in (1, 2, 3) for pid in repeat]
    plan += [(f"control:{n}", n) for n in controls]
    plan.sort(key=lambda x: not x[0].startswith("control:"))  # most informative first
    todo = [x for x in plan if x[0] not in done]
    for key, pid in progress(todo, f"{MODEL} suggestions", log=log):
        row = call(c, key, pid)
        log.info("%s http=%s %.1fs %s", key, row["http"], row["seconds"], row["scores"] or row["detail"])

    checks = {"suggestions_left_saved_scores_unchanged": stored(c) == before}

    # Accepted AI scores must not count as your own.
    p = next(x for x in photos if x["id"] == repeat[0])
    body = {"id": p["id"], "date": p["date"], "zone": p["zone"], "context": "other", "scores": p["scores"]}
    for label, source in (("after_accepting_ai", "ai_accepted"), ("after_rerating_having_seen_ai", "human")):
        c.patch(f"/api/photos/{p['id']}", json={**body, "scoreSource": source}).raise_for_status()
        call(c, f"check:{label}", p["id"])
        with sqlite3.connect(DATA / "physiquelog.db") as db:
            human = db.execute("SELECT human_scores_before FROM ai_suggestions WHERE photo_id=? ORDER BY id DESC LIMIT 1",
                               (p["id"],)).fetchone()[0]
        checks[f"{label}_counted_as_your_score"] = human is not None

    # Failure paths, without the model.
    class Garbage(BaseHTTPRequestHandler):
        def do_POST(self):
            self.rfile.read(int(self.headers["content-length"]))
            out = json.dumps({"response": "Looks great!"}).encode()
            self.send_response(200)
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

        def log_message(self, *a):
            pass

    fake = HTTPServer(("127.0.0.1", 0), Garbage)
    threading.Thread(target=fake.serve_forever, daemon=True).start()
    for label, url in (("invalid_reply", f"http://127.0.0.1:{fake.server_port}"), ("ollama_off", "http://127.0.0.1:9")):
        stop(ml)
        ml = start("main:app", "apps/ml", ML, {"OLLAMA_MODEL": MODEL, "OLLAMA_URL": url})
        checks[f"{label}_http"] = call(c, f"check:{label}", p["id"])["http"]
    stop(ml)
    checks["ml_service_off_http"] = call(c, "check:ml_off", p["id"])["http"]
    checks["saved_scores_after_failures_unchanged"] = stored(c)[p["id"]][0] == p["scores"]
    fake.shutdown()
    (OUT / "checks.json").write_text(json.dumps(checks, indent=2))

    ev = subprocess.run([sys.executable, "apps/ml/eval.py", str(DATA / "physiquelog.db")], cwd=ROOT,
                        capture_output=True, text=True)
    (OUT / "eval.txt").write_text(ev.stdout + ev.stderr)
    log.info("checks %s", checks)


try:
    main()
finally:
    for p in procs:
        p.terminate()
