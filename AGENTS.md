# Fitness Tracker — Agent Instructions

## Decisions
- 2026-12-23: Add a real backend that runs on localhost only: FastAPI (`apps/api`) + SQLite, photos as files on disk, real accounts with hashed passwords. It becomes the source of truth; browser storage (IndexedDB/localStorage) is the current state until it ships, then is imported once. Replaces the earlier "100% in-browser storage" decision (why: user wants an end-to-end app; data still never leaves the machine).
- 2026-12-23: Default units are Metric (`kg`, `cm`) (why: user preference).
- 2026-12-23: Image analysis starts with guided manual 0–10 rubric scoring + before/after slider + trend charts, then adds a decoupled FastAPI Vision/VLM service powered by local Ollama Vision models starting small and scaling up (why: fast working MVP, clean ground-truth labels, local privacy).
- 2026-12-23: Include Vercel / Cloudflare Pages config, multi-stage `Dockerfile`, and GitHub Actions CI/CD for production parity, but do NOT deploy remotely yet — run on localhost only until final implementation is ready (why: user preference).
- 2026-12-23: Use Podman only for productionization/container verification; use native localhost processes for regular development and testing (why: user preference).
- 2026-12-23: The Android app, biometric lock and reminders are low priority; do the other pending work first (why: user preference).
- 2026-12-23: Never commit or push video files to GitHub; keep them local, in the Git-ignored `demo/` folder (why: user instruction).
- 2026-12-23: Keep `docs/engineering/CHANGELOG.md` and `docs/engineering/ISSUE_TRACKER.md` updated live in the same commit whenever features, improvements, tests, or bug fixes are added (why: user wants a single live history of every change and issue resolved).

## Current Codebase Map
- **Frontend (`src/`):** React 18 + TypeScript + Vite (`src/App.tsx` single-DOM `228px` desktop sidebar rail + `320px` bottom bar; local `@fontsource/newsreader` + `@fontsource/dm-sans`; `src/features/*` for `Today`, `Capture`, `Compare`, `Vault`, `Log`, `Trends`, `Settings`, `Auth`, `CameraStudio`, `BulkImport`, `Timelapse`, `Rubric`).
- **Domain Core (`src/core/` + `shared/rubric.json`):** Pure TypeScript calculations (`metrics.ts`, `habits.ts`, `backup.ts`, `date.ts`, `quality.ts`) — South Asian/Global BMI & waist cutoffs, 7-day EMA, U.S. Navy BF%, WHtR visceral-fat proxy, 4-zone composite scores (including Face `energy`), Non-Zero Day streaks, Mini-Milestones, and recomposition detector.
- **Storage (`src/storage/`):** Pluggable adapter (`types.ts`) with browser implementation (`local.ts`, `db.ts`, `seed.ts`) and localhost server implementation (`http.ts`).
- **Backend API (`apps/api/`):** FastAPI + SQLite (`app/main.py`, `app/auth.py`, `app/repo.py`, `app/images.py`, `app/suggest.py`) with Hexagonal `typing.Protocol` ports in `app/ports.py`.
- **Local Vision ML (`apps/ml/`):** FastAPI microservice (`main.py`, `rubric-v2` prompt) calling local **Ollama** (`qwen2.5vl:3b` verified; `moondream` baseline tested) plus `eval.py` MAE harness.
- **Docs & QA:** `docs/` (`research/`, `product/`, `engineering/`, `guides/`, `support/`), `reports/qa/`, `tests/e2e/app.spec.ts` (Playwright), `.github/workflows/ci.yml` and `release.yml`.

## Standard Commands
- Dev: `npm run dev` (frontend `:5173`), `npm run api` (API `:8000`), `OLLAMA_MODEL=qwen2.5vl:3b npm run ml` (ML `:8001`)
- Verify: `npm run typecheck && npm run lint && npm test && npm run test:api && npm run test:ml && npm run build && npm run test:e2e`
- Container (productionization only): `podman build -t fitness-tracker .`
