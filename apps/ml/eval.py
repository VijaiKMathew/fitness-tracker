"""Compare model suggestions with your own scores, from the app's database.

    python3 eval.py [path/to/physiquelog.db]

Only scores you set before seeing a suggestion are used. Nothing leaves this machine.
"""

import hashlib
import json
import sqlite3
import statistics
import sys
from collections import defaultdict
from pathlib import Path

MIN_PHOTOS = 30
DEFAULT_DB = Path(__file__).resolve().parents[2] / "data" / "physiquelog.db"


def mae(pairs: list[tuple[float, float]]) -> float | None:
    return round(sum(abs(h - m) for h, m in pairs) / len(pairs), 3) if pairs else None


def _ranks(values: list[float]) -> list[float]:
    order = sorted(range(len(values)), key=values.__getitem__)
    ranks = [0.0] * len(values)
    start = 0
    while start < len(order):
        end = start
        while end + 1 < len(order) and values[order[end + 1]] == values[order[start]]:
            end += 1
        for i in order[start : end + 1]:
            ranks[i] = (start + end) / 2 + 1  # ties share the average rank
        start = end + 1
    return ranks


def spearman(pairs: list[tuple[float, float]]) -> float | None:
    if len(pairs) < 2:
        return None
    a, b = (_ranks([p[i] for p in pairs]) for i in (0, 1))
    if len(set(a)) == 1 or len(set(b)) == 1:
        return None
    return round(statistics.correlation(a, b), 3)


def is_held_out(photo_id: str) -> bool:
    """A fixed one-in-five test split that never changes as photos are added."""
    return hashlib.sha256(photo_id.encode()).digest()[0] % 5 == 0


def p95(values: list[int]) -> int | None:
    if not values:
        return None
    ordered = sorted(values)
    return ordered[max(0, -(-95 * len(ordered) // 100) - 1)]


def evaluate(rows: list[dict]) -> dict:
    """rows: one per model call, newest last. Groups by model, prompt and zone."""
    groups: dict[tuple, list[dict]] = defaultdict(list)
    models: dict[str, str] = {}
    for r in rows:
        if r["model"]:
            models[r["zone"]] = r["model"]
    for r in rows:
        model = r["model"] or models.get(r["zone"], "unknown")
        groups[(model, r["prompt_version"] or "unknown", r["zone"])].append(r)

    report = {}
    for (model, prompt, zone), calls in sorted(groups.items()):
        latest = {r["photo_id"]: r for r in calls if r["status"] == "ok" and r["human"]}
        test = {k: v for k, v in latest.items() if is_held_out(k)}
        train = {k: v for k, v in latest.items() if k not in test}
        keys = sorted({k for r in latest.values() for k in r["human"]})
        per_key = {}
        for key in keys:
            pairs = [(r["human"][key], r["scores"][key]) for r in test.values()
                     if key in r["human"] and key in r["scores"]]
            history = [r["human"][key] for r in train.values() if key in r["human"]]
            baseline = statistics.fmean(history) if history else None
            per_key[key] = {
                "n_test": len(pairs),
                "mae": mae(pairs),
                "baseline_mae": mae([(h, baseline) for h, _ in pairs]) if baseline is not None else None,
                "spearman": spearman(pairs),
            }
        report[f"{model} | {prompt} | {zone}"] = {
            "rated_photos": len(latest),
            "enough_data": len(latest) >= MIN_PHOTOS,
            "complete_json_rate": round(sum(r["status"] == "ok" for r in calls) / len(calls), 3),
            "latency_p95_ms": p95([r["latency_ms"] for r in calls if r["latency_ms"] is not None]),
            "metrics": per_key,
        }
    return report


def load(db: Path) -> list[dict]:
    con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    try:
        return [
            {
                **dict(r),
                "scores": json.loads(r["scores"]) if r["scores"] else {},
                "human": json.loads(r["human_scores_before"]) if r["human_scores_before"] else {},
            }
            for r in con.execute("SELECT * FROM ai_suggestions ORDER BY id")
        ]
    finally:
        con.close()


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_DB
    if not path.is_file():
        sys.exit(f"No database at {path}. Run the app and request some suggestions first.")
    result = evaluate(load(path))
    if not result:
        sys.exit("No suggestions recorded yet, so there is nothing to evaluate.")
    print(json.dumps(result, indent=2))
    if not all(g["enough_data"] for g in result.values()):
        print(f"\nFewer than {MIN_PHOTOS} rated photos in some groups: do not draw conclusions from them.")
