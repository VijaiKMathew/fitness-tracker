"""Local Ollama Vision service. Returns a full set of 0-10 suggestions or nothing.

Only apps/api calls this; the browser never does.
"""

import json
import os
import re
import urllib.request
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "moondream")
PROMPT_VERSION = "rubric-v2"
RUBRIC_PATH = Path(os.getenv("RUBRIC_PATH", Path(__file__).resolve().parents[2] / "shared" / "rubric.json"))
RUBRIC = json.loads(RUBRIC_PATH.read_text())

app = FastAPI(title="PhysiqueLog Vision Service", version="1.0.0")

Zone = Literal["abs", "biceps", "full_body", "face"]


class AnalyzeRequest(BaseModel):
    zone: Zone
    image_base64: str = Field(..., min_length=16, max_length=21_000_000)


def build_prompt(zone: str) -> str:
    lines = [
        f"- {f['key']}: {f['label']}. {f['hint']}." + (" Lower is better." if f.get("invert") else "")
        for f in RUBRIC[zone]["fields"]
    ]
    keys = ", ".join(f'"{f["key"]}"' for f in RUBRIC[zone]["fields"])
    return (
        f"You rate a fitness progress photo of the {RUBRIC[zone]['label']} zone.\n"
        "Score each item on a 0 to 10 scale (NOT 0 to 1; 0 = lowest, 5 = average, 10 = highest):\n" + "\n".join(lines) + "\n"
        f"Reply with one JSON object with exactly these keys: {keys}. "
        "Values are numbers from 0 to 10. Never diagnose medical conditions."
    )


def parse_scores(zone: str, raw_text: str) -> dict[str, float] | None:
    """All rubric keys as numbers from 0 to 10, or None. Unknown keys reject the reply."""
    match = re.search(r"\{[\s\S]*\}", raw_text)
    try:
        parsed = json.loads(match.group(0)) if match else None
    except json.JSONDecodeError:
        return None
    expected = {f["key"] for f in RUBRIC[zone]["fields"]}
    if not isinstance(parsed, dict) or set(parsed) != expected:
        return None
    if not all(
        isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 10 for v in parsed.values()
    ):
        return None
    return {k: round(float(v), 1) for k, v in parsed.items()}


@app.get("/health")
def health():
    return {"status": "ok", "model": OLLAMA_MODEL, "prompt_version": PROMPT_VERSION}


@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    payload = json.dumps(
        {
            "model": OLLAMA_MODEL,
            "prompt": build_prompt(req.zone),
            "images": [req.image_base64.split(",")[-1]],
            "format": "json",
            "stream": False,
        }
    ).encode()
    try:
        request = urllib.request.Request(OLLAMA_URL, data=payload, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(request, timeout=80) as resp:
            raw_text = json.loads(resp.read()).get("response", "")
    except (OSError, ValueError) as exc:
        raise HTTPException(502, "Local Ollama vision service unavailable.") from exc
    scores = parse_scores(req.zone, raw_text)
    if scores is None:
        raise HTTPException(422, "The model did not return every rubric score.")
    return {"zone": req.zone, "model": OLLAMA_MODEL, "prompt_version": PROMPT_VERSION, "scores": scores}
