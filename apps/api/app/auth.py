"""Password hashing (stdlib scrypt), server-side sessions and a login rate limit."""

import base64
import hashlib
import hmac
import secrets
import sqlite3
import time

from fastapi import Depends, HTTPException, Request, Response

from .config import SESSION_DAYS
from .db import get_db

COOKIE = "physiquelog_session"
_N, _R, _P = 2**14, 8, 1
_failures: dict[str, list[float]] = {}
MAX_FAILURES, WINDOW = 5, 300


def _scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P, dklen=32)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    return "scrypt$" + "$".join(
        base64.b64encode(x).decode() for x in (salt, _scrypt(password, salt))
    )


def verify_password(password: str, stored: str) -> bool:
    _, salt, digest = stored.split("$")
    return hmac.compare_digest(
        _scrypt(password, base64.b64decode(salt)), base64.b64decode(digest)
    )


DUMMY_HASH = hash_password(secrets.token_hex(8))  # keeps unknown emails equally slow


def check_rate(key: str) -> None:
    recent = [t for t in _failures.get(key, []) if time.monotonic() - t < WINDOW]
    _failures[key] = recent
    if len(recent) >= MAX_FAILURES:
        raise HTTPException(429, "Too many attempts. Please wait a few minutes.")


def record_failure(key: str) -> None:
    _failures.setdefault(key, []).append(time.monotonic())


def clear_failures(key: str | None = None) -> None:
    _failures.pop(key, None) if key else _failures.clear()


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(con: sqlite3.Connection, response: Response, user_id: str) -> None:
    token = secrets.token_urlsafe(32)
    max_age = SESSION_DAYS * 86400
    con.execute("DELETE FROM sessions WHERE expires_at < ?", (int(time.time()),))
    con.execute(
        "INSERT INTO sessions VALUES (?, ?, ?)",
        (_token_hash(token), user_id, int(time.time()) + max_age),
    )
    con.commit()
    # No Secure flag: the app is served over plain http on localhost only.
    response.set_cookie(COOKIE, token, max_age=max_age, httponly=True, samesite="strict")


def end_session(con: sqlite3.Connection, request: Request, response: Response) -> None:
    con.execute(
        "DELETE FROM sessions WHERE token_hash = ?",
        (_token_hash(request.cookies.get(COOKIE, "")),),
    )
    con.commit()
    response.delete_cookie(COOKIE)


def confirm_password(user_id: str, password: str, stored: str) -> bool:
    """Password check for a signed-in user, limited apart from the sign-in limit."""
    key = f"confirm:{user_id}"
    check_rate(key)
    if not verify_password(password, stored):
        record_failure(key)
        return False
    clear_failures(key)
    return True


def end_other_sessions(con: sqlite3.Connection, request: Request, user_id: str) -> None:
    con.execute(
        "DELETE FROM sessions WHERE user_id = ? AND token_hash != ?",
        (user_id, _token_hash(request.cookies.get(COOKIE, ""))),
    )


def current_user(request: Request, con: sqlite3.Connection = Depends(get_db)) -> sqlite3.Row:
    row = con.execute(
        "SELECT u.id, u.email, u.password_hash FROM sessions s JOIN users u ON u.id = s.user_id "
        "WHERE s.token_hash = ? AND s.expires_at > ?",
        (_token_hash(request.cookies.get(COOKIE, "")), int(time.time())),
    ).fetchone()
    if row is None:
        raise HTTPException(401, "Please sign in.")
    return row
