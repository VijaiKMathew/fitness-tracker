"""SQL for one user's records. Every statement is filtered by user_id."""

import json
import sqlite3

from .schemas import BodyEntry, PhotoEntry, Preferences, Profile

JSON_COLUMNS = {"tags", "scores"}


def _columns(entry) -> dict:
    data = entry.model_dump()
    for key in JSON_COLUMNS & data.keys():
        data[key] = json.dumps(data[key]) if data[key] else None
    return data


def _entry(model, row: sqlite3.Row):
    data = {k: row[k] for k in model.model_fields}
    for key in JSON_COLUMNS & data.keys():
        data[key] = json.loads(data[key]) if data[key] else None
    if "scores" in data:
        data["scores"] = data["scores"] or {}
    return model(**data)


def insert(con, table: str, user_id: str, entry, **extra) -> None:
    data = {"user_id": user_id, **_columns(entry), **extra}
    names = ", ".join(data)  # column names come from our models, never from input
    con.execute(
        f"INSERT INTO {table} ({names}) VALUES ({', '.join('?' * len(data))})", list(data.values())
    )


def update(con, table: str, user_id: str, entry) -> bool:
    data = _columns(entry)
    entry_id = data.pop("id")
    sets = ", ".join(f"{k} = ?" for k in data)
    cur = con.execute(
        f"UPDATE {table} SET {sets} WHERE user_id = ? AND id = ?",
        [*data.values(), user_id, entry_id],
    )
    return cur.rowcount > 0


def _rows(con, table: str, user_id: str):
    return con.execute(f"SELECT * FROM {table} WHERE user_id = ? ORDER BY date, rowid", (user_id,))


def list_body(con, user_id: str) -> list[BodyEntry]:
    return [_entry(BodyEntry, r) for r in _rows(con, "body_entries", user_id)]


def list_photos(con, user_id: str) -> list[PhotoEntry]:
    return [_entry(PhotoEntry, r) for r in _rows(con, "photo_entries", user_id)]


def photo_row(con, user_id: str, photo_id: str) -> sqlite3.Row | None:
    return con.execute(
        "SELECT * FROM photo_entries WHERE user_id = ? AND id = ?", (user_id, photo_id)
    ).fetchone()


def photo_entry(row: sqlite3.Row) -> PhotoEntry:
    return _entry(PhotoEntry, row)


def get_profile(con, user_id: str) -> dict:
    row = con.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
    profile = row and row["profile"]
    prefs = row and row["preferences"]
    return {
        "profile": json.loads(profile) if profile else None,
        "preferences": json.loads(prefs) if prefs else None,
    }


def set_profile(con, user_id: str, profile: Profile | None, preferences: Preferences | None) -> None:
    dump = lambda m: m.model_dump_json(by_alias=True, exclude_none=True) if m else None
    con.execute(
        "INSERT INTO profiles VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET "
        "profile = COALESCE(excluded.profile, profile), "
        "preferences = COALESCE(excluded.preferences, preferences)",
        (user_id, dump(profile), dump(preferences)),
    )


def get_habits(con, user_id: str) -> dict[str, list[str]]:
    rows = con.execute("SELECT date, items FROM habits WHERE user_id = ?", (user_id,))
    return {r["date"]: json.loads(r["items"]) for r in rows}


def set_habits(con, user_id: str, date: str, items: list[str]) -> None:
    if items:
        con.execute(
            "INSERT OR REPLACE INTO habits VALUES (?, ?, ?)", (user_id, date, json.dumps(items))
        )
    else:
        con.execute("DELETE FROM habits WHERE user_id = ? AND date = ?", (user_id, date))
