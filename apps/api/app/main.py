import base64
import binascii
import io
import json
import shutil
import sqlite3
import uuid
import zipfile
from contextlib import asynccontextmanager
from urllib.parse import urlsplit

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from pydantic import ValidationError
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import auth, images, repo
from .config import MAX_IMAGE_BYTES, MAX_IMPORT_BYTES, allowed_hosts
from .db import get_db, migrate
from .schemas import (
    BodyEntry,
    Camel,
    Credentials,
    HabitDay,
    ImportBundle,
    Password,
    PhotoEntry,
    Preferences,
    Profile,
    _check_date,
)
from .suggest import SuggestError, ask_model


@asynccontextmanager
async def lifespan(_app: FastAPI):
    migrate()
    yield


app = FastAPI(title="PhysiqueLog API", version="1.0.0", lifespan=lifespan)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts())


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        # SameSite does not separate localhost ports, so check the origin as well.
        origin = request.headers.get("origin")
        if origin and urlsplit(origin).netloc != request.headers.get("host"):
            return JSONResponse({"detail": "Cross-origin request refused."}, 403)
        length = request.headers.get("content-length")
        if length is None and request.headers.get("transfer-encoding"):
            return JSONResponse({"detail": "Content-Length is required."}, 411)
        limit = MAX_IMPORT_BYTES if request.url.path == "/api/import" else MAX_IMAGE_BYTES + 100_000
        if length and int(length) > limit:
            return JSONResponse({"detail": "That upload is too large."}, 413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


User = Depends(auth.current_user)
Db = Depends(get_db)


def dump(model):
    return model.model_dump(by_alias=True, exclude_none=True)


def missing():
    return HTTPException(404, "Not found.")


@app.get("/api/health")
def health():
    return {"status": "ok"}


# --- accounts ---
@app.post("/api/auth/register", status_code=201)
def register(body: Credentials, response: Response, con: sqlite3.Connection = Db):
    user_id, email = uuid.uuid4().hex, body.email.strip().lower()
    try:
        con.execute(
            "INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)",
            (user_id, email, auth.hash_password(body.password)),
        )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(409, "An account with that email already exists.") from exc
    auth.start_session(con, response, user_id)
    return {"id": user_id, "email": email}


@app.post("/api/auth/login")
def login(body: Credentials, response: Response, con: sqlite3.Connection = Db):
    email = body.email.strip().lower()
    auth.check_rate(email)
    row = con.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    ok = auth.verify_password(body.password, row["password_hash"] if row else auth.DUMMY_HASH)
    if not row or not ok:
        auth.record_failure(email)
        raise HTTPException(401, "Wrong email or password.")
    auth.clear_failures(email)
    auth.start_session(con, response, row["id"])
    return {"id": row["id"], "email": email}


@app.post("/api/auth/logout", status_code=204)
def logout(request: Request, response: Response, con: sqlite3.Connection = Db):
    auth.end_session(con, request, response)


@app.get("/api/auth/me")
def me(user=User):
    return {"id": user["id"], "email": user["email"]}


class ChangePasswordBody(Camel):
    current_password: str
    new_password: str


@app.post("/api/auth/change-password", status_code=204)
def change_password(
    body: ChangePasswordBody,
    request: Request,
    user=User,
    con: sqlite3.Connection = Db,
):
    if not auth.confirm_password(user["id"], body.current_password, user["password_hash"]):
        raise HTTPException(401, "Current password is wrong.")
    # The same limits as Credentials, or the new password could never sign in.
    if not 8 <= len(body.new_password) <= 200:
        raise HTTPException(400, "New password must be 8 to 200 characters.")
    con.execute(
        "UPDATE users SET password_hash = ? WHERE id = ?",
        (auth.hash_password(body.new_password), user["id"]),
    )
    auth.end_other_sessions(con, request, user["id"])
    con.commit()


@app.delete("/api/account", status_code=204)
def delete_account(body: Password, response: Response, user=User, con: sqlite3.Connection = Db):
    if not auth.confirm_password(user["id"], body.password, user["password_hash"]):
        raise HTTPException(403, "Wrong password.")
    con.execute("DELETE FROM users WHERE id = ?", (user["id"],))  # cascades to every table
    con.commit()
    shutil.rmtree(images.user_dir(user["id"]), ignore_errors=True)
    response.delete_cookie(auth.COOKIE)


# --- profile and habits ---
class ProfileUpdate(Camel):
    profile: Profile | None = None
    preferences: Preferences | None = None


@app.get("/api/profile")
def read_profile(user=User, con: sqlite3.Connection = Db):
    return repo.get_profile(con, user["id"])


@app.put("/api/profile", status_code=204)
def write_profile(body: ProfileUpdate, user=User, con: sqlite3.Connection = Db):
    repo.set_profile(con, user["id"], body.profile, body.preferences)
    con.commit()


@app.get("/api/habits")
def read_habits(user=User, con: sqlite3.Connection = Db):
    return repo.get_habits(con, user["id"])


@app.put("/api/habits/{date}", status_code=204)
def write_habits(date: str, body: HabitDay, user=User, con: sqlite3.Connection = Db):
    try:
        _check_date(date)
    except ValueError as exc:
        raise HTTPException(422, "Bad date.") from exc
    repo.set_habits(con, user["id"], date, body.items)
    con.commit()


# --- body entries ---
@app.get("/api/body")
def read_body(user=User, con: sqlite3.Connection = Db):
    return [dump(e) for e in repo.list_body(con, user["id"])]


@app.post("/api/body", status_code=201)
def create_body(entry: BodyEntry, user=User, con: sqlite3.Connection = Db):
    try:
        repo.insert(con, "body_entries", user["id"], entry)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(409, "That entry already exists.") from exc
    con.commit()
    return dump(entry)


@app.patch("/api/body/{entry_id}")
def update_body(entry_id: str, entry: BodyEntry, user=User, con: sqlite3.Connection = Db):
    if entry.id != entry_id or not repo.update(con, "body_entries", user["id"], entry):
        raise missing()
    con.commit()
    return dump(entry)


@app.delete("/api/body/{entry_id}", status_code=204)
def delete_body(entry_id: str, user=User, con: sqlite3.Connection = Db):
    cur = con.execute(
        "DELETE FROM body_entries WHERE user_id = ? AND id = ?", (user["id"], entry_id)
    )
    if not cur.rowcount:
        raise missing()
    con.commit()


# --- photos ---
@app.get("/api/photos")
def read_photos(user=User, con: sqlite3.Connection = Db):
    return [dump(e) for e in repo.list_photos(con, user["id"])]


@app.post("/api/photos", status_code=201)
def create_photo(
    meta: str = Form(...), file: UploadFile = File(...), user=User, con: sqlite3.Connection = Db
):
    try:
        entry = PhotoEntry.model_validate_json(meta)
    except ValidationError as exc:
        raise HTTPException(422, "Invalid photo details.") from exc
    if repo.photo_row(con, user["id"], entry.id):
        raise HTTPException(409, "That photo already exists.")
    try:
        name, mime = images.store(user["id"], file.file.read(MAX_IMAGE_BYTES + 1))
    except images.BadImage as exc:
        raise HTTPException(415, str(exc)) from exc
    try:
        repo.insert(con, "photo_entries", user["id"], entry, file_name=name, mime=mime)
        con.commit()
    except Exception:
        images.remove(user["id"], [name])
        raise
    return dump(entry)


@app.patch("/api/photos/{photo_id}")
def update_photo(photo_id: str, entry: PhotoEntry, user=User, con: sqlite3.Connection = Db):
    if entry.id != photo_id or not repo.update(con, "photo_entries", user["id"], entry):
        raise missing()
    con.commit()
    return dump(entry)


@app.delete("/api/photos/{photo_id}", status_code=204)
def delete_photo(photo_id: str, user=User, con: sqlite3.Connection = Db):
    row = repo.photo_row(con, user["id"], photo_id)
    if not row:
        raise missing()
    con.execute("DELETE FROM photo_entries WHERE user_id = ? AND id = ?", (user["id"], photo_id))
    con.commit()
    images.remove(user["id"], [row["file_name"]])


@app.get("/api/photos/{photo_id}/image")
def photo_image(photo_id: str, user=User, con: sqlite3.Connection = Db):
    row = repo.photo_row(con, user["id"], photo_id)
    path = row and images.user_dir(user["id"]) / row["file_name"]
    if not path or not path.is_file():
        raise missing()
    return FileResponse(path, media_type=row["mime"])


@app.post("/api/photos/{photo_id}/suggest")
def suggest(photo_id: str, user=User, con: sqlite3.Connection = Db):
    row = repo.photo_row(con, user["id"], photo_id)
    if not row:
        raise missing()
    image = (images.user_dir(user["id"]) / row["file_name"]).read_bytes()

    def record(status: str, latency: int, result: dict | None = None):
        # Human scores as they were before the model was seen, for unbiased evaluation.
        human = row["scores"] if row["score_source"] != "ai_accepted" else None
        try:
            con.execute(
                "INSERT INTO ai_suggestions (user_id, photo_id, zone, model, prompt_version, status, "
                "scores, human_scores_before, latency_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (user["id"], photo_id, row["zone"], result and result["model"],
                 result and result["promptVersion"], status,
                 result and json.dumps(result["scores"]), human, latency),
            )
            con.commit()
        except sqlite3.IntegrityError:
            raise missing() from None  # the photo was deleted while the model was working

    try:
        result = ask_model(row["zone"], image)
    except SuggestError as exc:
        if exc.kind == "invalid":
            record("invalid", exc.latency_ms)
        raise HTTPException(exc.status, str(exc)) from exc
    record("ok", result["latencyMs"], result)
    return {"photoId": photo_id, **result}


# --- import, export ---
def decode(data_url: str) -> bytes:
    head, _, payload = data_url.partition(",")
    if not head.startswith("data:image/") or "base64" not in head:
        raise images.BadImage("Unsupported image.")
    try:
        return base64.b64decode(payload, validate=True)
    except binascii.Error as exc:
        raise images.BadImage("Damaged image.") from exc


@app.post("/api/import")
def import_bundle(
    bundle: ImportBundle, mode: str = "merge", user=User, con: sqlite3.Connection = Db
):
    """merge: add only what is new (safe to repeat). replace: swap in the bundle."""
    if mode not in ("merge", "replace"):
        raise HTTPException(422, "Unknown mode.")
    uid = user["id"]
    existing = {r["id"]: r["file_name"] for r in con.execute(
        "SELECT id, file_name FROM photo_entries WHERE user_id = ?", (uid,))}
    new_files: list[str] = []
    old_files: list[str] = []
    skipped: list[dict] = []
    added = {"body": 0, "photos": 0}
    try:
        ready = []
        for entry in bundle.photo_entries:
            if mode == "merge" and entry.id in existing:
                continue
            url = bundle.images.get(entry.id)
            try:
                if url:
                    name, mime = images.store(uid, decode(url))
                elif entry.id in existing:  # older export without images: keep our copy
                    source = images.user_dir(uid) / existing[entry.id]
                    name, mime = images.store(uid, source.read_bytes())
                else:
                    raise images.BadImage("No image in the file.")
            except (images.BadImage, OSError) as exc:
                skipped.append({"id": entry.id, "date": entry.date, "reason": str(exc)})
                continue
            new_files.append(name)
            ready.append((entry, name, mime))

        if mode == "replace":
            # A photo whose replacement is unusable would be lost, so stop instead.
            lost = [s["id"] for s in skipped if s["id"] in existing]
            if lost:
                raise HTTPException(422, "An existing photo could not be read. Nothing was changed.")
            old_files = list(existing.values())
            con.execute("DELETE FROM photo_entries WHERE user_id = ?", (uid,))
            con.execute("DELETE FROM body_entries WHERE user_id = ?", (uid,))
            if bundle.habits is not None:
                con.execute("DELETE FROM habits WHERE user_id = ?", (uid,))
        for entry, name, mime in ready:
            repo.insert(con, "photo_entries", uid, entry, file_name=name, mime=mime)
            added["photos"] += 1
        have = {r["id"] for r in con.execute("SELECT id FROM body_entries WHERE user_id = ?", (uid,))}
        for entry in bundle.body_entries:
            if entry.id not in have:
                repo.insert(con, "body_entries", uid, entry)
                added["body"] += 1
        current = repo.get_profile(con, uid)
        keep = mode == "merge"
        repo.set_profile(
            con, uid,
            None if keep and current["profile"] else bundle.profile,
            None if keep and current["preferences"] else bundle.preferences,
        )
        habits = repo.get_habits(con, uid)
        for date, items in (bundle.habits or {}).items():
            repo.set_habits(con, uid, date, list(dict.fromkeys([*habits.get(date, []), *items])))
        con.commit()
    except Exception:
        con.rollback()
        images.remove(uid, new_files)
        raise
    images.remove(uid, old_files)
    return {"added": added, "skipped": skipped}


@app.get("/api/export")
def export(user=User, con: sqlite3.Connection = Db):
    uid = user["id"]
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        stored = repo.get_profile(con, uid)
        data = {
            **stored,
            "bodyEntries": [dump(e) for e in repo.list_body(con, uid)],
            "photoEntries": [dump(e) for e in repo.list_photos(con, uid)],
            "habits": repo.get_habits(con, uid),
        }
        archive.writestr("data.json", json.dumps(data, indent=2))
        for row in con.execute("SELECT id, file_name FROM photo_entries WHERE user_id = ?", (uid,)):
            path = images.user_dir(uid) / row["file_name"]
            if path.is_file():
                archive.write(path, f"photos/{row['id']}{path.suffix}")
    return Response(
        buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="physiquelog-export.zip"'},
    )
