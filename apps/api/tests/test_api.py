import base64
import io
import json

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import auth, main
from app.suggest import SuggestError


@pytest.fixture
def data(tmp_path, monkeypatch):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    auth.clear_failures()
    return tmp_path


def client(email=None):
    c = TestClient(main.app, base_url="http://127.0.0.1")
    c.__enter__()
    if email:
        assert c.post("/api/auth/register", json={"email": email, "password": "test-pass-123"}).status_code == 201
    return c


def jpeg(exif=False, size=(40, 30)):
    img = Image.new("RGB", size, (20, 90, 60))
    out = io.BytesIO()
    extra = {}
    if exif:
        e = Image.Exif()
        e[0x0112] = 6  # rotate 90 degrees
        e[0x010F] = "SecretCam"
        extra["exif"] = e
    img.save(out, "JPEG", **extra)
    return out.getvalue()


PHOTO = {"id": "p1", "date": "2026-12-01", "zone": "biceps", "context": "other", "scores": {"size": 6}}
BODY = {"id": "b1", "date": "2026-12-01", "weightKg": 80.5, "waistCm": 90}


def upload(c, meta=PHOTO, content=None):
    return c.post("/api/photos", data={"meta": json.dumps(meta)}, files={"file": ("a.jpg", content or jpeg(), "image/jpeg")})


def files(root):
    return sorted(p for p in (root / "private-photos").rglob("*") if p.is_file())


def test_auth_required_sessions_and_rate_limit(data):
    c = client()
    for path in ("/api/auth/me", "/api/body", "/api/photos", "/api/profile", "/api/export"):
        assert c.get(path).status_code == 401
    c = client("a@example.test")
    cookie = c.post("/api/auth/login", json={"email": "A@example.test", "password": "test-pass-123"}).headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie
    assert b"test-pass-123" not in (data / "physiquelog.db").read_bytes()
    assert c.post("/api/auth/logout").status_code == 204
    assert c.get("/api/auth/me").status_code == 401
    wrong = {"email": "a@example.test", "password": "wrong-pass-123"}
    assert [c.post("/api/auth/login", json=wrong).status_code for _ in range(6)] == [401] * 5 + [429]


def test_cross_origin_and_foreign_host_are_refused(data):
    c = client("a@example.test")
    assert c.post("/api/body", json=BODY, headers={"origin": "http://127.0.0.1:9999"}).status_code == 403
    assert c.post("/api/body", json=BODY, headers={"origin": "http://127.0.0.1"}).status_code == 201
    assert c.get("/api/health", headers={"host": "evil.example"}).status_code == 400


def test_body_profile_habits_round_trip(data):
    c = client("a@example.test")
    assert c.post("/api/body", json=BODY).status_code == 201
    assert c.post("/api/body", json=BODY).status_code == 409
    assert c.patch("/api/body/b1", json={**BODY, "weightKg": 79}).status_code == 200
    assert c.get("/api/body").json()[0]["weightKg"] == 79
    assert c.post("/api/body", json={**BODY, "id": "b2", "weightKg": -1}).status_code == 422
    c.put("/api/profile", json={"profile": {"heightCm": 170, "sex": "female"}})
    c.put("/api/profile", json={"preferences": {"photoOnlyMode": True}})
    saved = c.get("/api/profile").json()
    assert saved["profile"]["heightCm"] == 170 and saved["preferences"]["photoOnlyMode"] is True
    c.put("/api/habits/2026-12-01", json={"items": ["Drank Water"]})
    assert c.get("/api/habits").json() == {"2026-12-01": ["Drank Water"]}
    assert c.delete("/api/body/b1").status_code == 204


def test_upload_validation_and_metadata_stripping(data):
    c = client("a@example.test")
    assert upload(c, content=b"<svg xmlns='http://www.w3.org/2000/svg'/>").status_code == 415
    assert upload(c, content=b"not an image").status_code == 415
    assert upload(c, meta={**PHOTO, "scores": {"made_up": 3}}).status_code == 422
    assert upload(c, meta={**PHOTO, "id": "../x"}).status_code == 422
    assert not (data / "private-photos").exists() or not files(data)
    assert upload(c, content=jpeg(exif=True)).status_code == 201
    stored = files(data)[0].read_bytes()
    assert b"SecretCam" not in stored
    assert Image.open(io.BytesIO(stored)).size == (30, 40)  # orientation applied


def test_user_b_cannot_touch_user_a(data):
    a, b = client("a@example.test"), client("b@example.test")
    a.post("/api/body", json=BODY)
    upload(a)
    assert b.get("/api/body").json() == [] and b.get("/api/photos").json() == []
    assert b.patch("/api/body/b1", json=BODY).status_code == 404
    assert b.delete("/api/body/b1").status_code == 404
    assert b.get("/api/photos/p1/image").status_code == 404
    assert b.patch("/api/photos/p1", json=PHOTO).status_code == 404
    assert b.delete("/api/photos/p1").status_code == 404
    assert b.post("/api/photos/p1/suggest").status_code == 404
    assert len(a.get("/api/body").json()) == 1 and a.get("/api/photos/p1/image").status_code == 200


def bundle(**over):
    url = "data:image/jpeg;base64," + base64.b64encode(jpeg()).decode()
    return {
        "version": 2,
        "profile": {"heightCm": 170, "sex": "male"},
        "bodyEntries": [BODY],
        "photoEntries": [PHOTO],
        "images": {"p1": url},
        "habits": {"2026-12-01": ["Drank Water"]},
        **over,
    }


def test_import_is_repeatable_reports_skips_and_replace_is_safe(data):
    c = client("a@example.test")
    svg = "data:image/svg+xml;base64," + base64.b64encode(b"<svg/>").decode()
    first = c.post("/api/import", json=bundle(
        photoEntries=[PHOTO, {**PHOTO, "id": "p2"}], images={**bundle()["images"], "p2": svg})).json()
    assert first["added"] == {"body": 1, "photos": 1} and [s["id"] for s in first["skipped"]] == ["p2"]
    again = c.post("/api/import", json=bundle()).json()
    assert again["added"] == {"body": 0, "photos": 0} and len(files(data)) == 1
    bad = c.post("/api/import?mode=replace", json=bundle(images={"p1": svg}))
    assert bad.status_code == 422 and len(c.get("/api/photos").json()) == 1 and len(files(data)) == 1
    assert c.post("/api/import?mode=replace", json=bundle(bodyEntries=[])).status_code == 200
    assert c.get("/api/body").json() == [] and len(files(data)) == 1


def test_export_and_account_deletion(data):
    import zipfile

    c = client("a@example.test")
    c.post("/api/import", json=bundle())
    archive = zipfile.ZipFile(io.BytesIO(c.get("/api/export").content))
    assert set(archive.namelist()) == {"data.json", "photos/p1.jpg"}
    assert c.request("DELETE", "/api/account", json={"password": "nope"}).status_code == 403
    assert c.request("DELETE", "/api/account", json={"password": "test-pass-123"}).status_code == 204
    assert files(data) == [] and c.get("/api/auth/me").status_code == 401
    assert c.post("/api/auth/login", json={"email": "a@example.test", "password": "test-pass-123"}).status_code == 401


def test_suggestions_are_stored_apart_from_human_scores(data, monkeypatch):
    c = client("a@example.test")
    upload(c)
    reply = {"scores": {"size": 1, "vascularity": 2, "separation": 3}, "model": "m", "promptVersion": "v", "latencyMs": 5}
    monkeypatch.setattr(main, "ask_model", lambda zone, image: reply)
    assert c.post("/api/photos/p1/suggest").json()["scores"]["size"] == 1
    assert c.get("/api/photos").json()[0]["scores"] == {"size": 6}

    def offline(zone, image):
        raise SuggestError(503, "The local AI is not available right now.", "offline")

    monkeypatch.setattr(main, "ask_model", offline)
    assert c.post("/api/photos/p1/suggest").status_code == 503


def change(c, current, new):
    return c.post("/api/auth/change-password", json={"currentPassword": current, "newPassword": new})


def test_password_change_signs_out_other_sessions_only(data):
    a, other = client("a@example.test"), client()
    other.post("/api/auth/login", json={"email": "a@example.test", "password": "test-pass-123"})
    bystander = client("b@example.test")
    assert change(a, "test-pass-123", "new-pass-4567").status_code == 204
    assert a.get("/api/auth/me").status_code == 200
    assert other.get("/api/auth/me").status_code == 401
    assert bystander.get("/api/auth/me").status_code == 200


def test_new_password_must_be_one_that_can_sign_in(data):
    c = client("a@example.test")
    assert change(c, "test-pass-123", "x" * 201).status_code == 400
    assert change(c, "test-pass-123", "x" * 7).status_code == 400
    assert change(c, "test-pass-123", "x" * 200).status_code == 204
    assert client().post("/api/auth/login", json={"email": "a@example.test", "password": "x" * 200}).status_code == 200


def test_password_guessing_from_a_session_is_limited(data):
    c = client("a@example.test")
    assert [change(c, "wrong-pass-123", "new-pass-4567").status_code for _ in range(6)] == [401] * 5 + [429]
    assert c.request("DELETE", "/api/account", json={"password": "test-pass-123"}).status_code == 429
    # Guesses from a session must not lock the owner out of signing in.
    assert client().post("/api/auth/login", json={"email": "a@example.test", "password": "test-pass-123"}).status_code == 200


def test_discreet_mode_is_saved_and_imported(data):
    c = client("a@example.test")
    c.put("/api/profile", json={"preferences": {"discreetMode": True}})
    assert c.get("/api/profile").json()["preferences"]["discreetMode"] is True
    d = client("b@example.test")
    d.post("/api/import", json=bundle(preferences={"discreetMode": True}))
    assert d.get("/api/profile").json()["preferences"]["discreetMode"] is True
