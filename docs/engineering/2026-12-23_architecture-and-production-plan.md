# Architecture & Productionization Plan

**Version:** 0.5.0  
**Date:** 2026-12-23  
**Status:** P1.1 bug fixes are done (21/21 Vitest, 6/6 Playwright, build pass). Habit check-ins, mini-milestones, compare modes and a direct Suggest Score button also landed in P1, ahead of their planned phases. **Next:** P1.2 to P1.4.  
**Goal:** A calm, privacy-first fitness tracker with a real frontend and backend, running on localhost, while practicing CI/CD and local **Ollama Vision** MLOps.

A visual walkthrough of the app, codebase and architecture is in the [app guide](../guides/2026-12-23_app-guide.html).

---

## 1. Architecture

### Current (built)

```text
Browser: React + TypeScript + Vite
  App.tsx ──> core/metrics.ts          (pure formulas)
         └──> storage/db.ts ──> localStorage  (users, profile, body, photo metadata)
                            └──> IndexedDB    (photo data URLs)

apps/ml (FastAPI + Ollama)  : scaffold, not called by the frontend
```

### Target (P1.4 onward)

```text
Browser: React app
  features/* ──> storage interface ──> HTTP client  (/api, same origin via Vite proxy)
                                            │
apps/api (FastAPI, 127.0.0.1:8000)          ▼
  auth │ profile │ body │ photos │ export │ account delete │ suggest
     │                    │                                   │
     ▼                    ▼                                   ▼
  SQLite             data/private-photos/               apps/ml (127.0.0.1:8001)
                     (gitignored, not web-served)              │
                                                              ▼
                                                        Ollama (local)
```

The browser never calls `apps/ml` directly. Health formulas and composite scores stay in `src/core/metrics.ts`; the API stores raw values and sub-scores only.

### Data model (SQLite)

| Table | Columns | Notes |
|---|---|---|
| `users` | `id`, `email` (unique), `password_hash`, `created_at` | argon2id hashes |
| `sessions` | `token_hash`, `user_id`, `expires_at` | server-side, revocable |
| `profiles` | `user_id` (PK), `height_cm`, `sex`, `age`, `population`, `target_weight_kg` | one per account |
| `body_entries` | `user_id`, `id` (PK together), `date`, `weight_kg`, `waist_cm`, `neck_cm`, `hip_cm`, `chest_cm`, `bicep_left_cm`, `bicep_right_cm`, `notes` | |
| `photo_entries` | `user_id`, `id` (PK together), `date`, `zone`, `context`, `scores` (JSON, nullable), `file_name`, `mime`, `notes` | `scores` is null when unrated |
| `ai_suggestions` | `id`, `user_id`, `photo_id`, `model`, `prompt_version`, `scores` (JSON), `latency_ms`, `created_at` | never overwrites human scores |

### API

Every route except register and login requires a session, and every query is filtered by the session's `user_id`.

| Method and path | Job |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me` | accounts and sessions |
| `GET`, `PUT /api/profile` | profile |
| `GET`, `POST /api/body`; `PATCH`, `DELETE /api/body/{id}` | body entries |
| `GET`, `POST /api/photos`; `PATCH`, `DELETE /api/photos/{id}` | photo entries (multipart upload) |
| `GET /api/photos/{id}/image` | authenticated image bytes |
| `POST /api/photos/{id}/suggest` | AI suggestion through `apps/ml` |
| `GET /api/export` | zip with JSON **and images** |
| `DELETE /api/account` | hard delete of rows and files |

### Security and privacy rules
- Both services bind to `127.0.0.1`. No remote deploy.
- Session cookie is `httpOnly` and `SameSite=Strict`; login is rate limited.
- Uploads: accept JPEG, PNG and WebP only (no SVG), enforce a size limit, re-encode to strip EXIF/GPS, save under random file names outside the web root.
- No photo bytes or passwords in logs.
- v1 has **no offline sync**: the app needs the local API running.

---

## 2. Phased Plan

### P1: Local frontend prototype (built)
Dashboard, Body Log, Photo Vault with 0–10 rubric, wipe compare, trend charts, blur toggle, JSON export/import, demo profiles, PWA files, Dockerfile, CI workflow, `apps/ml` scaffold.

### P1.1: Fix known bugs
| Item | Done when | Status |
|---|---|---|
| Git repository and first commit | no user photos or secrets tracked | Done |
| Backup includes images and habits | export then import in a clean browser shows every photo | Done |
| Import is validated and confirmed | a bad file changes nothing | Done |
| Local date, not UTC | at 03:00 IST the default date is today | Done |
| Time-aware EMA: `alpha = 1 - 0.75^days` (minimum 1 day) | daily entries unchanged; longer gaps weigh the new value more | Done |
| Unrated scores are not saved as 5 | untouched sliders save no value | Done. Scores saved earlier keep their 5s |
| Delete confirmation; storage errors shown | no silent loss | Done. Storage-error messages are not tested automatically |
| `.dockerignore` | `docker build` succeeds on macOS | Done. Built and served with Podman; the container needed `--add-host` to work around a DNS fault on this Mac's Podman |
| 320px test asserts no overflow | test fails when overflow is introduced | Done. It found and fixed a Photo Vault overflow |

### P1.2: Storage interface and UI split
- A `Storage` interface with async per-entry `create`, `update`, `delete`. Replace the save-whole-list effects.
- Split `App.tsx` into one module per section under `src/features/`.
- **Done when:** existing tests and E2E pass with the local adapter, and no component imports `db.ts` directly.

### P1.3: Backend `apps/api`
- FastAPI, SQLite, migrations, the data model and API above.
- **Done when:** `pytest` covers auth, upload validation, export, account delete, and proves user A cannot read, change or delete user B's rows or images.

### P1.4: Connect frontend and migrate data
- HTTP adapter, sign up and sign in screens, Vite `/api` proxy.
- One-time import that reads **IndexedDB and localStorage directly** (the old JSON export has no images). The user picks which local profile goes into their account. Re-running it creates no duplicates.
- Demo profiles are not imported (their images are SVG).
- **Done when:** counts of entries and images match before and after, and local data is kept until the user confirms.

### P1.4b: Suggest score
- A shared rubric definition (keys, direction, anchors) used by both TypeScript and Python.
- `apps/ml` prompt lists exact keys and which are lower-is-better, requests JSON output, rejects unknown or missing keys.
- UI shows the suggestion next to the user's score. Nothing is saved without the user's action.
- **Done when:** a mocked-model test covers valid, partial and malformed replies, and Ollama-off shows a calm error.

### P1.4c: Run and verify together
- `docker-compose` for web, api, ml. CI runs typecheck, Vitest, pytest, build and Playwright.

### P1.5: Photo Studio and Lazy-Beginner UX
Three testable slices, with API migrations for the new fields.

- **Slice A: data model and pure domain logic (`src/core/` + tests)**
  - Extend `PhotoEntry` with backward-compatible optional fields: `albumType` (`"official" | "motivation_pump"`), `cameraType` (`"rear_distance" | "front_close" | "imported"`), `lighting`, `tags`.
  - Add `HabitEntry` (Non-Zero Day check-ins, `restDay`, optional micro-menu action), a milestone generator `buildMilestones(startKg, targetKg, chunkKg)` tracked against the weight trend, and `ProfilePreferences` (`photoOnlyMode`, `hideBmiWeight`, `streaksEnabled`, `checkInCadenceDays`).
  - Unit tests: milestone generation, official-only trend filtering, Non-Zero Day logic, backward-compatible JSON import.
- **Slice B: six-section UI and lazy-beginner hub**
  - Six sections (Today, Capture, Compare, Vault, Log, Trends) plus a Settings drawer; mobile thumb-zone bottom bar from 320px.
  - Today: 1-tap Non-Zero Day buttons, 2/5/10-minute no-equipment micro-menu, mini-milestone bar with optional non-food reward label, calm trend readout, adherence-neutral wording (no red failure banners).
  - Log and Vault: 1-tap context chips (`Morning Fasted`, `High Sodium`, `Low Sleep`, `Walked`, `Bloated`, `Rest Day`), official vs pump/motivation album filter, toggles for photo-only mode, hiding BMI/weight, and streaks off/freeze.
- **Slice C: capture studio and multi-mode compare**
  - Ghost overlay camera (`getUserMedia` + `<canvas>`): previous photo over the live view, opacity slider, rule-of-thirds and center-line grid, 3s/5s/10s countdown, lens/distance checklist, fallback to file upload when the camera is denied or unavailable.
  - Bulk import and retro-crop: align historical photos to the zone baseline with pan/zoom.
  - Side-by-side (with date/weight/waist badges) and cross-dissolve fade beside the wipe slider; gentle warning on `front_close` vs `rear_distance`.
- Verify every slice with typecheck, tests, build, and localhost checks at 320px, desktop and keyboard only.

### P2: Timelapse and Android
- On-device timelapse of `official` zone photos via `<canvas>` + `MediaRecorder` (WebM) or GIF, with date/weight stamps and frame-speed control.
- Capacitor Android build (`npx cap add android`, `@capacitor/camera`), biometric vault lock, gentle 2–4 week local reminders. The phone needs a reachable API, so decide then between a LAN server and a hosted one.
- ESLint/Prettier and accessibility checks in CI.

### P3: Hosted deployment (only when you decide to deploy)
- PostgreSQL with row-level security, encrypted S3/R2 with pre-signed URLs, passkeys/OAuth, HTTPS, GDPR/DPDP export and delete.
- `packages/metrics` and `packages/ui` if a second app appears.

### P4: Vision AI and MLOps
- MediaPipe Pose and FaceMesh alignment, blur and exposure gate.
- Model benchmark (`moondream`, `llama3.2-vision`, larger) behind the same schema.
- Eval harness and drift monitoring, see section 3. Check consistency across lighting, skin tones and genders.

---

## 3. AI Evaluation Plan
**No evaluation has been run yet.** Targets are proposals to revisit after the first baseline.

| Metric | Definition | Proposed target |
|---|---|---|
| MAE | mean absolute difference between AI and human sub-score (0–10) | below 1.5 and below the baseline |
| Spearman ρ | rank agreement per sub-metric across photos | at least 0.5 |
| Complete-JSON rate | replies with every required key and valid numbers | at least 95% |
| Latency | p95 seconds per image on this Mac | under 30 s |
| Baseline | predict the mean human score of the training photos for that sub-metric | the model must beat it |

Rules: use only explicitly rated human scores; report per zone, per sub-metric and by capture context; keep a fixed held-out set; record model and prompt version. Use at least 30 rated photos per zone before reading MAE or ρ.

---

## 4. Quality Gates
- No raw user photos or secrets in Git.
- Error states are calm and actionable; no scolding copy.
- Every feature ships with unit tests, and E2E from P1.4c.
