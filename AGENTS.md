# Fitness Tracker — Agent Instructions

## Decisions
- 2026-12-23: MVP storage is 100% local in the browser using IndexedDB for images and localStorage/JSON export-import for metrics (why: zero cloud cost, maximum privacy for body photos).
- 2026-12-23: Default units are Metric (`kg`, `cm`) (why: user preference).
- 2026-12-23: Image analysis starts with guided manual 0–10 rubric scoring + before/after slider + trend charts, then adds a decoupled FastAPI Vision/VLM service powered by local Ollama Vision models starting small and scaling up (why: fast working MVP, clean ground-truth labels, local privacy).
- 2026-12-23: Include Vercel / Cloudflare Pages config, multi-stage `Dockerfile`, and GitHub Actions CI/CD for production parity, but do NOT deploy remotely yet — run on localhost only until final implementation is ready (why: user preference).
