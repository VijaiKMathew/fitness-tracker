import io
import json
import urllib.request

import pytest
from fastapi.testclient import TestClient

import eval as harness
import main

client = TestClient(main.app)
BODY = {"zone": "biceps", "image_base64": "A" * 32}
GOOD = {"size": 5, "vascularity": 3, "separation": 4}


def reply_with(monkeypatch, text=None, error=None):
    def fake(request, timeout):
        if error:
            raise error
        return io.BytesIO(json.dumps({"response": text}).encode())

    monkeypatch.setattr(urllib.request, "urlopen", fake)


def test_prompt_names_every_key_and_direction():
    prompt = main.build_prompt("face")
    for key in ("chubbiness", "jawline", "puffiness", "energy", "refreshed"):
        assert f'"{key}"' in prompt
    assert prompt.count("Lower is better") == 2


def test_valid_reply(monkeypatch):
    reply_with(monkeypatch, json.dumps(GOOD))
    assert client.post("/analyze", json=BODY).json()["scores"] == GOOD


@pytest.mark.parametrize("text", [
    json.dumps({"size": 5}),  # partial
    json.dumps({**GOOD, "extra": 1}),  # unknown key
    json.dumps({**GOOD, "size": 40}),  # out of range
    json.dumps({**GOOD, "size": "high"}),
    "I think this looks great!",  # malformed
    "{not json",
])
def test_bad_replies_are_rejected(monkeypatch, text):
    reply_with(monkeypatch, text)
    assert client.post("/analyze", json=BODY).status_code == 422


def test_ollama_off(monkeypatch):
    reply_with(monkeypatch, error=OSError("refused"))
    assert client.post("/analyze", json=BODY).status_code == 502


def test_metrics_on_fixtures():
    assert harness.mae([(3, 4), (5, 4), (7, 8)]) == 1.0
    assert harness.spearman([(1, 2), (2, 3), (3, 9)]) == 1.0
    assert harness.spearman([(1, 5), (2, 5)]) is None
    assert harness.p95(list(range(1, 101))) == 95


def test_report_uses_only_rated_photos_and_flags_small_samples():
    row = lambda i, status="ok", human=True: {
        "photo_id": f"p{i}", "zone": "biceps", "model": "m" if status == "ok" else None,
        "prompt_version": "rubric-v1", "status": status, "latency_ms": 100,
        "scores": {"size": 5}, "human": {"size": 6} if human else {},
    }
    report = harness.evaluate([row(i) for i in range(10)] + [row(10, human=False), row(11, "invalid")])
    group = next(iter(report.values()))
    assert group["rated_photos"] == 10 and group["enough_data"] is False
    assert group["complete_json_rate"] == round(11 / 12, 3)
