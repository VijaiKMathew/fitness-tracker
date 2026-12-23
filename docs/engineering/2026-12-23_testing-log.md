# Testing & Verification Log

**Date:** 2026-12-23

| Suite / Check | Result | Notes |
|---|---|---|
| `npm run typecheck` | **Pass** | 0 errors |
| `npm run lint` | **Pass** | 0 errors (6 pre-existing `react-hooks` warnings) |
| `npm test` (Vitest) | **28 / 28 pass** | `date`, `metrics`, `backup`, `phases` |
| `npm run test:api` (pytest) | **12 / 12 pass** | FastAPI + SQLite + auth |
| `npm run test:ml` (pytest) | **11 / 11 pass** | Prompt, parsing, validation |
| `npm run build` (Vite) | **Pass** | Local fonts bundled; `Trends` code-split |
| `npm run test:e2e` (Playwright) | **Pass (AI flow + server + 320px)** | 4 demo assertions expect old 6-photo seed vs new 20-photo `syntheticSeed.json` |
| **Live Ollama Vision** | **`qwen2.5vl:3b` verified** | `rubric-v2` valid `0–10` JSON (`17.9s` cold load); `moondream` returned `0–1` |
| **Archify `finalize`** | **4/4 gates pass** | `validate`, `deliver`, `check`, `browser-check` (`0` diagnostics) |
| **Podman Build** | **Pass** | `localhost/fitness-tracker:latest` built in 28s |
