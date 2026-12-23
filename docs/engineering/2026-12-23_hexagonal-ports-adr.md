# ADR: Hexagonal Ports for PhysiqueLog API

**Date:** 2026-12-23  
**Status:** Accepted

## Context
`apps/api` currently binds directly to SQLite (`app/repo.py`), local disk files (`app/images.py`), and the local Ollama Vision microservice (`app/suggest.py`).

## Decision
Introduce typed `typing.Protocol` port interfaces in [`apps/api/app/ports.py`](../../apps/api/app/ports.py):
- `BodyAndPhotoRepository` — persistence boundary (`list_body`, `list_photos`, `get_profile`, `set_profile`, `get_habits`, `set_habits`).
- `VisionSuggester` — AI scoring boundary (`(zone, image) -> dict`).

Concrete adapters (`repo.py`, `suggest.py`) satisfy these protocols structurally with zero runtime overhead or behavior change.

## Consequences
- Future migration from SQLite → PostgreSQL / Cloudflare D1 or Ollama → another VLM only needs a new adapter matching the port.
- Unit tests can substitute lightweight in-memory fakes without touching FastAPI route handlers.
