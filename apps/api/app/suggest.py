"""Calls apps/ml. The browser never talks to the model service directly."""

import base64
import json
import time
import urllib.error
import urllib.request

from .config import ml_url
from .schemas import ZONE_KEYS


class SuggestError(Exception):
    def __init__(self, status: int, message: str, kind: str, latency_ms: int = 0):
        super().__init__(message)
        self.status, self.kind, self.latency_ms = status, kind, latency_ms


def ask_model(zone: str, image: bytes) -> dict:
    body = json.dumps({"zone": zone, "image_base64": base64.b64encode(image).decode()}).encode()
    request = urllib.request.Request(
        f"{ml_url()}/analyze", data=body, headers={"Content-Type": "application/json"}
    )
    started = time.monotonic()
    elapsed = lambda: int((time.monotonic() - started) * 1000)
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            data = json.loads(response.read())
    except urllib.error.HTTPError as exc:
        if exc.code == 422:
            raise SuggestError(
                502, "The model's reply was incomplete. Your scores are unchanged.", "invalid", elapsed()
            ) from exc
        raise SuggestError(503, "The local AI is not available right now.", "offline") from exc
    except (OSError, ValueError) as exc:
        raise SuggestError(503, "The local AI is not available right now.", "offline") from exc

    scores = data.get("scores")
    if not isinstance(scores, dict) or set(scores) != set(ZONE_KEYS[zone]) or not all(
        isinstance(v, (int, float)) and 0 <= v <= 10 for v in scores.values()
    ):
        raise SuggestError(
            502, "The model's reply was incomplete. Your scores are unchanged.", "invalid", elapsed()
        )
    return {
        "scores": scores,
        "model": str(data.get("model", "unknown")),
        "promptVersion": str(data.get("prompt_version", "unknown")),
        "latencyMs": elapsed(),
    }
