# Fitness Tracker — Agent Instructions

## Decisions
- 2026-12-23: Add a real backend that runs on localhost only: FastAPI (`apps/api`) + SQLite, photos as files on disk, real accounts with hashed passwords. It becomes the source of truth; browser storage (IndexedDB/localStorage) is the current state until it ships, then is imported once. Replaces the earlier "100% in-browser storage" decision (why: user wants an end-to-end app; data still never leaves the machine).
- 2026-12-23: Default units are Metric (`kg`, `cm`) (why: user preference).
- 2026-12-23: Image analysis starts with guided manual 0–10 rubric scoring + before/after slider + trend charts, then adds a decoupled FastAPI Vision/VLM service powered by local Ollama Vision models starting small and scaling up (why: fast working MVP, clean ground-truth labels, local privacy).
- 2026-12-23: Include Vercel / Cloudflare Pages config, multi-stage `Dockerfile`, and GitHub Actions CI/CD for production parity, but do NOT deploy remotely yet — run on localhost only until final implementation is ready (why: user preference).
- 2026-12-23: Use Podman only for productionization/container verification; use native localhost processes for regular development and testing (why: user preference).
- 2026-12-23: The Android app, biometric lock and reminders are low priority; do the other pending work first (why: user preference).
