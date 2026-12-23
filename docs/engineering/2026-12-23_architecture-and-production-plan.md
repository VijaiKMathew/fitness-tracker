# Architecture and Phased Plan

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Goal:** a calm, private fitness tracker with a real frontend and backend on localhost, while practising CI/CD and local vision-model MLOps.  
Requirement-by-requirement status: [product spec](../product/2026-12-23_research-and-product-spec.md).

---

## 1. Where the work is (as of 2026-12-23)

| Location | Branch | Contains | Merged / pushed |
|---|---|---|---|
| `~/Documents/Other-AI-stuff/1c-in-progress/fitness-tracker` | `main` | P1 to P2 partial, P4 harness | Merged. **Not pushed**: GitHub still has `d936bcc` (P1.1) |
| `~/Documents/Other-AI-stuff/1c-in-progress/fitness-tracker-phases` (Git worktree) | `all-phases` | Same code, fully merged into `main` | Safe to remove once it holds no data you want |

- The earlier worktree `fitness-tracker-p1.1` (branch `p1.1-fixes`) was merged and removed.
- **Data warning:** the API stores accounts and photos in `data/` inside whichever folder you start it from.

To run the new app:

```bash
cd ~/Documents/Other-AI-stuff/1c-in-progress/fitness-tracker
npm install
npm run api     # terminal 1, port 8000
npm run dev     # terminal 2, open the address it prints
npm run ml      # optional terminal 3, port 8001, needs Ollama and a vision model
```

## 2. Test results (`main` after the merge, 2026-12-23)

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` (frontend) | 28 of 28 |
| `npm run test:api` | 8 of 8 |
| `npm run test:ml` | 11 of 11 |
| `npm run test:e2e` (starts its own API with a temporary data folder) | 12 of 12 |
| `npm run build` | Passed; first load 221 kB (71 kB gzip), charts load on demand (412 kB) |
| Live run: register, upload, suggest, delete account | Passed; suggestion correctly reports the AI as unavailable |
| Design detector (source and sign-in page) | No findings |
| `docker-compose config` | Valid. **Images not built, stack not run** |
| CI on GitHub | **Not run** for this code (not pushed) |
| Web `Dockerfile` build | Passed for P1.1; **not repeated** since |
| Real vision model | **Never run** |
| Final code and security review | **Not done** (interrupted) |

## 3. Architecture (as built)

```text
Browser: React + TypeScript + Vite
  App.tsx (shell) ──> features/{Auth,Today,Capture,Compare,Vault,Log,Trends,Settings,...}
                          │            └──> core/  (metrics, backup, habits, quality, date)
                          ▼
                    storage/types.ts (Store)
              local.ts ──┘            └── http.ts ── /api (same origin, Vite proxy)
        localStorage + IndexedDB                        │
             (demo mode)                                ▼
                                  apps/api  FastAPI, 127.0.0.1:8000
                                     │            │              │
                                  SQLite    data/private-photos   ▼
                                                        apps/ml  127.0.0.1:8001 ──> Ollama
shared/rubric.json  is read by the app, apps/api and apps/ml
```

The browser never calls `apps/ml`. Composite scores are computed in the frontend; the API stores raw values and sub-scores.

### Data model (SQLite, migration 1)

| Table | Columns |
|---|---|
| `users` | `id`, `email`, `password_hash`, `created_at` |
| `sessions` | `token_hash`, `user_id`, `expires_at` |
| `profiles` | `user_id`, `profile` (JSON), `preferences` (JSON) |
| `body_entries` | `user_id`, `id`, `date`, weight and tape columns, `notes`, `tags` |
| `photo_entries` | `user_id`, `id`, `date`, `zone`, `context`, `album_type`, `camera_type`, `lighting`, `tags`, `scores`, `score_source`, `notes`, `file_name`, `mime` |
| `habits` | `user_id`, `date`, `items` |
| `ai_suggestions` | `id`, `user_id`, `photo_id`, `zone`, `model`, `prompt_version`, `status`, `scores`, `human_scores_before`, `latency_ms`, `created_at` |

### API

All routes except health, register and login need a session.

| Route | Job |
|---|---|
| `GET /api/health` | liveness |
| `POST /api/auth/register · login · logout`, `GET /api/auth/me` | accounts |
| `DELETE /api/account` | delete rows and photo files (password required) |
| `GET · PUT /api/profile` | profile and preferences |
| `GET /api/habits`, `PUT /api/habits/{date}` | daily check-ins |
| `GET · POST /api/body`, `PATCH · DELETE /api/body/{id}` | body entries |
| `GET · POST /api/photos`, `PATCH · DELETE /api/photos/{id}` | photo entries (multipart upload) |
| `GET /api/photos/{id}/image` | owner-only image |
| `POST /api/photos/{id}/suggest` | AI suggestion through `apps/ml` |
| `POST /api/import?mode=merge or replace` | repeatable merge, or full replace |
| `GET /api/export` | zip of data and images |

## 4. Phases

| Phase | Scope | Status |
|---|---|---|
| P1 | Browser-only prototype | **Done**, on `main` |
| P1.1 | Data-safety bug fixes | **Done**, on `main` |
| P1.2 | Storage interface, split `App.tsx` | **Done**, on `main` |
| P1.3 | Backend API | **Done**, on `main` |
| P1.4 | Connect frontend, sign-in, import | **Done**, on `main` |
| P1.4b | Suggest score | **Built**, no real model yet |
| P1.4c | Compose and CI | **Partial**: written, not run |
| P1.5 | Photo studio and beginner experience | **Mostly done** |
| P2 | Timelapse, Android, linting | **Partial**: timelapse only |
| P3 | Hosted deployment | **Excluded** until you decide to deploy |
| P4 | Vision AI and MLOps | **Partial**: harness and image-quality hints |

### P1: prototype
Local profiles, body log, photo vault with rubric, wipe compare, trends, backup, PWA files, Dockerfile, CI, model-service scaffold.

### P1.1: bug fixes
Backup includes images; validated, confirmed import; local dates; time-aware trend; unrated scores not saved as 5; delete confirmation; storage errors shown; `.dockerignore`; 320px test.

### P1.2: storage and UI split
`Store` interface with one write per record, browser and server adapters, one module per section, lazy-loaded charts. **Done when** tests pass and screens depend on the interface. *Exception:* Settings still calls the server and browser modules directly for import and account deletion.

### P1.3: backend
**Done when** `pytest` covers auth, upload validation, import, export, account deletion, and shows user B cannot read, change or delete user A's data. Met.

### P1.4: connect
**Done when** entry and image counts match after import, a second import adds nothing, and browser data stays until you delete it. Met in end-to-end tests.

### P1.4b: suggest score
**Done when** valid, partial, malformed and model-off replies are handled. Met with a mocked model. *Remaining:* install a vision model (`ollama pull moondream`, about 1.7 GB) and try it.

### P1.4c: run and verify together
**Done when** the compose stack serves the app and CI runs typecheck, Vitest, both pytest suites, build and Playwright. *Remaining:* build and run compose (downloads `python:3.12-slim` and packages); push and watch CI.

### P1.5: photo studio and beginner experience
| Slice | Status |
|---|---|
| A. Data model and logic | Done |
| B. Six sections and Today | Done; missing guidance cards, weekly view, discreet mode, milestone roadmap |
| C. Camera, bulk import, compare modes | Done; real camera untested |

### P2: timelapse and Android
- Done: WebM timelapse.
- Not built: GIF.
- **Low priority:** Capacitor Android, biometric lock and reminders (needs a Java runtime and a choice between a local-network and a hosted API; a local network would change the localhost-only decision).
- Not built: ESLint, Prettier, accessibility checks in CI.

### P3: hosted deployment (excluded for now)
PostgreSQL with row-level security, encrypted object storage, passkeys or OAuth, HTTPS, data-protection export and delete. Note that `vercel.json` would deploy only the browser demo.

### P4: vision AI and MLOps
- Built: `apps/ml/eval.py`, blur and exposure hints, prompt versioning.
- Not built: MediaPipe alignment, model benchmark, drift monitoring, fairness checks across lighting, skin tones and genders.
- No results exist.

## 5. AI evaluation plan

Run with `python3 apps/ml/eval.py`. It reads the app database and prints, per model, prompt and zone:

| Metric | Meaning | Proposed target |
|---|---|---|
| Mean absolute error | average gap from your 0–10 score | below 1.5 and below the baseline |
| Spearman | same ordering of photos as yours | at least 0.5 |
| Complete-reply rate | every rubric key, valid numbers | at least 95% |
| Latency p95 | 95th percentile per image | under 30 s |
| Baseline | predict your average from the training photos | the model must beat it |

Rules: only scores set before seeing a suggestion; a fixed one-in-five test split; at least 30 rated photos per zone before drawing conclusions.

## 6. Next steps

| # | Step | Needs your approval |
|---|---|---|
| 1 | Final code and security review | No |
| 2 | Push `main` (the repository is public) | Yes |
| 3 | Build and run compose | Yes: downloads |
| 4 | Install a vision model and test suggestions | Yes: download |
| 5 | UI critique, keyboard walkthrough, real-camera test | Camera: you |
| 6 | Rewrite the HTML app guide for the new architecture | No |
| 7 | Remaining P1.5 items, then linting, accessibility checks and GIF | Some downloads |
| 8 | **Low priority:** Android app, biometric lock, reminders | Java runtime download; API reachability decision |

## 7. Quality gates
- No real photos, databases or secrets in Git.
- Calm, actionable errors; no scolding copy.
- Every feature ships with tests.
