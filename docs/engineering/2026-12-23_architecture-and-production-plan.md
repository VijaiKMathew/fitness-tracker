# Architecture & Productionization Plan

**Version:** 0.4.0  
**Date:** 2026-12-23  
**Status:** P1 MVP + PWA + Capacitor config + Docker/CI + `apps/ml` scaffold **complete** (7/7 Vitest passing, localhost only). **P1.5 (Ultimate Photo Studio & Lazy-Beginner UX)** ready to implement next.  
**Goal:** Build a calm, privacy-first, multi-platform fitness tracker (Web → PWA → Android) while practicing real-world productionization, DevOps, GitHub CI/CD, and local **Ollama Vision** MLOps patterns.

---

## 1. Scalable Architecture (Multi-App Ready)

```text
fitness-tracker/
├── .github/workflows/ci.yml    # typecheck, unit tests, build (Playwright added in P2)
├── apps/
│   └── ml/                     # Decoupled FastAPI + local Ollama Vision service
├── docs/
│   ├── research/               # Reddit/X deep research & competitor analysis
│   ├── product/                # Spec, feature matrix, 4-zone rubric, open decisions
│   └── engineering/            # This plan, MLOps blueprint, MAANG roadmap
├── public/                     # PWA manifest, icon.svg, offline sw.js
├── src/
│   ├── core/                   # Pure TS domain logic (metrics, milestones, habits, types)
│   ├── storage/                # Pluggable adapter (IndexedDB/localStorage -> API/S3)
│   ├── components/             # ErrorBoundary, CaptureStudio, CompareStudio, MicroMenu
│   └── App.tsx                 # 6-section calm shell (Today, Capture, Compare, Vault, Log, Trends)
├── capacitor.config.ts         # Android (.apk / .aab) packaging config
├── Dockerfile                  # Multi-stage Nginx production build
├── vercel.json                 # SPA rewrite config (no remote deploy yet)
└── DESIGN.md                   # Design tokens, IA & anti-anxiety UX rules
```

When scaling to multiple apps (e.g., native Expo mobile app, internal ML eval dashboard), promote `src/core/` → `packages/metrics` and reusable UI primitives → `packages/ui` in a pnpm/Turborepo workspace.

---

## 2. Phased Implementation Plan

### Phase 1: Local-First MVP — **DONE**
- Pure domain metrics (`EMA`, `BMI`, `WHtR`, `Navy BF%`, `South Asian/Global` cutoffs, `4-zone composite`, `detectRecomposition`) + **7/7 Vitest tests passing**.
- Namespaced per-user storage (`IndexedDB` + `localStorage` + JSON export/import) with login screen and 3 synthetic demo users (`Arjun`, `Priya`, `Karthik`).
- Core UI: Dashboard, Body Log, Photo Vault + 0–10 rubric scorer, Before/After Wipe Slider with context-mismatch warning, 4-zone Trend charts, Privacy Blur toggle.
- PWA (`manifest.json`, `icon.svg`, `sw.js`), `ErrorBoundary`, `capacitor.config.ts`, `Dockerfile`, `vercel.json`, GitHub Actions `ci.yml`, and `apps/ml` FastAPI + Ollama Vision scaffold.

### Phase 1.5: Ultimate Photo Studio & Lazy-Beginner UX — **NEXT (Localhost)**
Split into 3 clean, testable vertical slices:

- **Slice A — Data Model & Pure Domain Logic (`src/core/` + tests):**
  - Extend `PhotoEntry` with backward-compatible optional fields: `albumType` (`"official" | "motivation_pump"`), `cameraType` (`"rear_distance" | "front_close" | "imported"`), `lighting`, and `tags`.
  - Add `HabitEntry` (Non-Zero Day check-ins, `restDay`, optional Micro-Menu action) + `Milestone` generator (`buildMilestones(startKg, targetKg, chunkKg)` tracked against 7-day EMA) + `ProfilePreferences` (`photoOnlyMode`, `hideBmiWeight`, `streaksEnabled`, `checkInCadenceDays`).
  - Add unit tests covering milestone generation, official-only trend filtering, Non-Zero Day logic, and backward-compatible JSON import.

- **Slice B — Calm 6-Section UI & Lazy-Beginner Hub (`src/components/` + `src/App.tsx`):**
  - Reorganize top/bottom navigation into responsive **6 sections**: `Today`, `Capture`, `Compare`, `Vault`, `Log`, `Trends` (+ `Settings` drawer) — mobile thumb-zone bottom bar (`320px+`).
  - **Today Hub:** 1-tap Non-Zero Day buttons, 2/5/10-min No-Equipment Micro-Menu, Mini-Milestone progress bar with optional non-food reward label, calm 7-day EMA readout, adherence-neutral wording (no red failure banners).
  - **Log & Vault Upgrades:** 1-tap context chips (`Morning Fasted`, `High Sodium`, `Low Sleep`, `Walked`, `Bloated`, `Rest Day`), `Official Baseline` vs `Pump/Motivation` album filter, and Dysmorphia-Safe toggles (`Photo-Only Mode`, `Hide BMI/Weight`, `Streaks off/freeze`).

- **Slice C — Capture Studio & Multi-Mode Compare (`src/components/`):**
  - **Ghost Overlay Camera (`getUserMedia` + `<canvas>`):** Live viewfinder with semi-transparent previous photo overlay, opacity slider, rule-of-thirds + center-line grid, **3s/5s/10s countdown timer**, lens/distance mini-checklist, and graceful fallback to file upload if camera permission is denied/unavailable.
  - **Bulk Import + Retro-Crop:** Import multiple historical photos and align them against the chosen zone baseline using pan/zoom framing.
  - **Compare Modes:** Add **Side-by-Side** (with date/weight/waist badge) and **Cross-Dissolve Fade slider** alongside the existing **Wipe Slider**. Add gentle warning on `front_close` vs `rear_distance` lens mismatch.
  - *(Note: Verify all slices with `npm run typecheck && npm test && npm run build` and live localhost testing at `320px` + desktop + keyboard navigation.)*

### Phase 2: Timelapse Export, E2E QA, Android & DevOps
- **On-Device Timelapse Generator:** Render chronological `official` zone photos via `<canvas>` + `MediaRecorder` (`WebM`) / GIF export with date/weight stamps and frame-speed control (100% browser-side, zero upload).
- **Automated Quality Gates:** Add ESLint/Prettier + **Playwright E2E** smoke test (login → Non-Zero log → upload photo → compare slider → export JSON) + accessibility check + `320px` viewport check in GitHub Actions.
- **Git & Container Verification:** Initialize Git repo, verify `docker build` locally, keep **no remote deploy** until final sign-off.
- **Android Build (Capacitor):** Run `npx cap add android`, wire `@capacitor/camera`, biometric vault lock (`Face/Fingerprint`), and gentle 2–4 week local reminders.

### Phase 3: Cloud Sync & Multi-App Monorepo
- Extract `packages/metrics` and `packages/ui` (shared across Web, Capacitor/Expo Android, Eval Dashboard).
- Optional backend (`apps/api`): Auth (Passkeys/OAuth2), PostgreSQL with Row-Level Security (RLS), encrypted S3/R2 object storage with short-lived pre-signed URLs, GDPR/DPDP Act one-click Export & Hard Delete.

### Phase 4: Local Vision AI & MLOps (`apps/ml`)
- **Pre-processing & Auto-Alignment:** Add MediaPipe **Pose** and **FaceMesh** (eye/shoulder lock) to eliminate jitter in timelapses + automated blur/exposure quality checks before scoring.
- **Local Ollama Vision Loop:** Connect UI "Suggest Score (Local AI)" button to `apps/ml` (`POST /analyze`). Start with a small model (`moondream`), benchmark larger vision models (`llama3.2-vision`, etc.) behind the same JSON schema.
- **Eval Harness & Drift Monitoring:** Log **MAE** and **Spearman rank correlation** vs. human 0–10 rubric scores (never silently overwrite human labels; check consistency across lighting, skin tones, and genders).

---

## 3. Quality, Privacy & Design Gates
- Root stays clean (`README.md`, `DESIGN.md`, `AGENTS.md`, `package.json`, `capacitor.config.ts`, `Dockerfile`, `vercel.json`, `src/`, `public/`, `apps/`, `docs/`, `.github/`).
- No raw user photos, synthetic personal photos, or secrets committed to Git (`.gitignore` enforced).
- All user-facing error states friendly, calm, and actionable; zero scolding copy or dark patterns.
- Every heavy/new feature ships with unit tests (and E2E starting Phase 2) before merging.
