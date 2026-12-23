import sqlite3
from collections.abc import Iterator

from .config import data_dir

# Append new scripts; never edit a released one. PRAGMA user_version tracks progress.
MIGRATIONS = [
    """
    CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
    CREATE TABLE profiles (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      profile TEXT, preferences TEXT);
    CREATE TABLE body_entries (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id TEXT NOT NULL, date TEXT NOT NULL, weight_kg REAL NOT NULL, waist_cm REAL, neck_cm REAL,
      hip_cm REAL, chest_cm REAL, bicep_left_cm REAL, bicep_right_cm REAL, notes TEXT, tags TEXT,
      PRIMARY KEY (user_id, id));
    CREATE TABLE photo_entries (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id TEXT NOT NULL, date TEXT NOT NULL, zone TEXT NOT NULL, context TEXT NOT NULL,
      album_type TEXT, camera_type TEXT, lighting TEXT, tags TEXT, scores TEXT, score_source TEXT,
      notes TEXT, file_name TEXT NOT NULL, mime TEXT NOT NULL, PRIMARY KEY (user_id, id));
    CREATE TABLE habits (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date TEXT NOT NULL, items TEXT NOT NULL, PRIMARY KEY (user_id, date));
    CREATE TABLE ai_suggestions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL,
      photo_id TEXT NOT NULL, zone TEXT NOT NULL, model TEXT, prompt_version TEXT,
      status TEXT NOT NULL, scores TEXT, human_scores_before TEXT, latency_ms INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id, photo_id) REFERENCES photo_entries(user_id, id) ON DELETE CASCADE);
    """,
]


def connect() -> sqlite3.Connection:
    data_dir().mkdir(parents=True, exist_ok=True, mode=0o700)
    con = sqlite3.connect(data_dir() / "physiquelog.db", check_same_thread=False, timeout=15)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def migrate() -> None:
    con = connect()
    try:
        con.execute("PRAGMA journal_mode = WAL")
        done = con.execute("PRAGMA user_version").fetchone()[0]
        for number, script in enumerate(MIGRATIONS[done:], start=done + 1):
            con.executescript(f"BEGIN;{script};PRAGMA user_version = {number};COMMIT;")
    finally:
        con.close()


def get_db() -> Iterator[sqlite3.Connection]:
    con = connect()
    try:
        yield con
    finally:
        con.close()
