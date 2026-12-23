"""Decoupled FastAPI + Local Ollama Vision Service (Phase 3/4 MLOps).

Suggests 0-10 rubric scores for Abs, Biceps, Full Body, or Face without
overwriting human ground-truth scores.
"""

import json
import os
import re
import urllib.request
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "moondream")
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]

app = FastAPI(title="PhysiqueLog Vision Service", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

Zone = Literal["abs", "biceps", "full_body", "face"]


class AnalyzeRequest(BaseModel):
    zone: Zone
    image_base64: str = Field(..., min_length=16, max_length=14_000_000)


def parse_clamped_scores(raw_text: str) -> dict[str, float]:
    """Extract JSON object from model output and clamp numeric scores to [0, 10]."""
    match = re.search(r"\{[\s\S]*\}", raw_text)
    if not match:
        return {}
    try:
        parsed = json.loads(match.group(0))
    except json.JSONDecodeError:
        return {}
    if not isinstance(parsed, dict):
        return {}
    cleaned: dict[str, float] = {}
    for k, v in parsed.items():
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            cleaned[str(k)] = round(max(0.0, min(10.0, float(v))), 1)
    return cleaned


@app.get("/health")
def health():
    return {"status": "ok", "model": OLLAMA_MODEL, "ollama_url": OLLAMA_URL}


@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    extra = (
        " Include an 'energy' score (0-3 = drowsy/tired, 4-6.5 = active/steady, 7-10 = energetic/alert)."
        if req.zone == "face"
        else ""
    )
    prompt = (
        f"You are a fitness progress evaluator. Rate this '{req.zone}' photo "
        "on a 0-10 scale for each relevant rubric metric and return ONLY valid JSON "
        f"with numeric keys.{extra} Never diagnose medical conditions."
    )
    payload = json.dumps(
        {
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "images": [req.image_base64.split(",")[-1]],
            "stream": False,
        }
    ).encode("utf-8")

    try:
        request = urllib.request.Request(
            OLLAMA_URL,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        raw_text = data.get("response", "")
        return {
            "zone": req.zone,
            "model": OLLAMA_MODEL,
            "parsed_scores": parse_clamped_scores(raw_text),
            "raw_response": raw_text,
            "note": "Human-in-the-loop suggestion only; review before saving.",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Local Ollama vision service unavailable or returned an error.",
        ) from exc
