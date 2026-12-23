# Changelog

All notable changes to **PhysiqueLog** are documented chronologically in this file.
Every new feature, fix, refactor, and test run is appended here automatically as work lands.

---

## [Unreleased] — 2026-12-23

### Added
- **Editorial UI Upgrade:** Bundled local `@fontsource/newsreader` (`400`, `500`) and `@fontsource/dm-sans` (`400`, `500`, `600`) with zero external CDN calls.
- **Desktop Sidebar Rail (`>=1024px`):** Single-DOM sticky `228px` sidebar with custom `<BrandMark />` (from `public/icon.svg`), `:hover`/`:active`/`:focus-visible` states, `::selection` & `caret-color`, styled `<progress>` track, and keyboard shortcuts (`1–6` views, `b` privacy blur toggle).
- **5-Second `Today` Launchpad:** Editorial date header, inline **Quick Weigh-in (`±0.1 kg` stepper + 1-tap save)**, clean 7-day dot matrix, and `"This week's note"` copy.
- **Direct-Drag `Compare` Studio:** Pointer-draggable `.compare-stage`, hidden range slider in `side_by_side`, and descriptive zone/date `alt` text.
- **High-Contrast `Trends` Charts:** Warm `#6b6760` raw weight line (`5.62:1` contrast), target weight `ReferenceLine`, dual `YAxis` (`0–10` right axis) + `Legend` on Face chart, warning ink darkened to `#92400e` (`6.37:1` on `#fef3c7`).
- **Interactive Architecture & Engineering Docs:** Validated Archify standalone HTML diagram (`docs/guides/2026-12-23_physiquelog-architecture.html`), Impeccable critique & upgrade record, hosting comparison (Cloudflare vs. Vercel vs. Firebase), Stitch & DevTools MCP guide, Skills & MCP log, Testing log, and live Issue Tracker (`docs/engineering/ISSUE_TRACKER.md`).
- **Synthetic 10-Month Demo Data:** Expanded `arjun` (`100.0 → 73.0 kg`) and `karthik` (`66.0 → 84.0 kg`) demo fixtures with synthetic check-in images (`public/synthetic/`, `src/storage/syntheticSeed.json`).

### Fixed
- **Privacy Blur Leaks:** Threaded `blur` prop into `CameraStudio` ghost overlay and `BulkImport` crop preview so body photos stay blurred whenever `"Photos Blurred"` is active.
- **Capture Cognitive Load:** Collapsed `"Rate it now (optional)"` inside `Capture.tsx` so photo capture stays fast and judgment-free.
- **Discreet Mode Masking:** Renamed `"Vault"` → `"Gallery"`, `"Photos Blurred"` → `"Hidden"`, and masked user name in `discreetMode`.
- **Arjun / Karthik Demo Image Loading:** Updated `ensureSeedUsers()` in `src/storage/db.ts` to backfill missing synthetic images into IndexedDB and refresh stale pre-synthetic demo metadata.
- **Copy Consistency:** Replaced `"Body Log"` → `"Log"` in `Trends.tsx` empty state and removed literal text checkmarks inside habit buttons.
- **Backup Restore & CI E2E Fixtures (`ISS-014`):** Allowed local `/synthetic/` image URLs in `parseBackup()` (`src/core/backup.ts`) so exported demo backups re-import cleanly, and updated 4 demo-mode expectations in `tests/e2e/app.spec.ts` to match the 20-photo `syntheticSeed.json` (`100.0 → 73.0 kg`, selecting `face` zone for timelapse).

### Testing
- `npm run typecheck`: Pass (0 errors)
- `npm run lint`: Pass (0 errors, 6 pre-existing `react-hooks` warnings)
- `npm test` (Vitest): **28 / 28 pass**
- `npm run test:api` (pytest): **12 / 12 pass**
- `npm run test:ml` (pytest): **11 / 11 pass**
- `npm run build` (Vite): Pass (`index` `235.41 kB`, `Trends` code-split `412.18 kB`, fonts bundled locally)
- `npm run test:e2e` (Playwright): **12 / 12 pass** (37.1s)

---

## [1.0.0] — 2026-12-23

### Added
- `253f089` — Marked AI score suggestions as experimental in UI.
- `ce0c681` — Added Hexagonal Architecture `typing.Protocol` ports (`apps/api/app/ports.py`) and ADR via [PR #1](https://github.com/VijaiKMathew/fitness-tracker/pull/1).
- `6dc48a5` — Secured password change (`POST /api/auth/change-password`) and persisted `discreetMode`.
- `9a129ff` — Release `v1.0.0`: Stitch Warm Editorial polish (`4px`/`8px` radii) and manual GitHub Release workflow (`.github/workflows/release.yml`).
- `17a2ef5` — Added `discreetMode` toggle (neutral `<title>` and header label `"Daily Notes"`).
- `2af5ce7` — Added ESLint + Prettier in CI, change-password API + UI, last-7-days strip, collapsible milestone roadmap, and South Asian beginner guidance card.
- `44712f8` — Fixed flaky E2E save/reload race in `tests/e2e/app.spec.ts` and bumped ML prompt to `rubric-v2` (explicit `0–10` scale).
- `f78821f` — Recorded Podman-only container rule and `moondream` baseline smoke test (`5.85 s`, `0–1` scale).
- `cf71b84` — Spec and phased plan v1.0 with full requirements and status.
- `0c0a448` — Docker Compose files, CI for API/ML/E2E, test config, and control sizing.
- `3441bbe` — Localhost FastAPI + SQLite backend (`apps/api`), real accounts, and feature-module frontend (`src/features/*`).
- `d936bcc` — Verified Docker/Podman build and closed P1.1.
- `3a92bac` — P1.1 data safety and correctness fixes.
- `113d8a2` — Non-Zero Day habits, Mini-Milestones, multi-mode Compare (`wipe`, `side_by_side`, `fade`), local AI UI trigger, and `apps/ml/eval.py` MAE harness.
- `1fab6b7` — Organized HTML guide under `docs/guides/` and added quick links in `README.md`.
- `f270126` — Security hardening: upload MIME/size caps (`15 MB` image, `10 MB` JSON), ML payload cap, and HTTP security headers (`nginx.conf`, `vercel.json`).
- `4ff60d5` — Initial PhysiqueLog MVP: South Asian BMI/waist cutoffs, 7-day EMA weight smoothing, U.S. Navy BF%, WHtR visceral-fat proxy, 4-zone photo vault (`Abs`, `Biceps`, `Full Body`, `Face` with `Drowsy`/`Active`/`Energetic` alertness), Before/After wipe slider, multi-user demo login, QA reports, and `apps/ml` Ollama Vision scaffold.

### Live Vision Benchmark
- **`moondream:latest` (1.7 GB, `rubric-v1`):** `5.85 s` latency — collapsed outputs to `0.6–0.9` (`0–1` scale).
- **`qwen2.5vl:3b` (3.2 GB, `rubric-v2`):** `17.9 s` cold load — returned valid `0–10` JSON (`chubbiness: 5.0, jawline: 7.0, puffiness: 3.0, energy: 7.0, refreshed: 8.0`).
