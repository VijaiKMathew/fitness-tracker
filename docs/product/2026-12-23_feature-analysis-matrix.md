# Feature Analysis & Prioritization Matrix

**Version:** 0.3.0  
**Date:** 2026-12-23  
**Framework:** Value vs. Complexity across Phase 1 (frontend prototype), P1.1–P1.4 (fixes and localhost backend, **next**), Phase 1.5 (Ultimate Photo Studio & Lazy-Beginner UX), Phase 2 (DevOps/Android/Cloud), and Phase 3–4 (Scale & MLOps).

---

## 1. Complete Feature Matrix

| Feature | User Value | Effort | Phase | Status | Notes |
|---|---|---|---|---|---|
| **Local Multi-User Login + 3 Seeded Dummy Users** | High | Low | P1 | **Partial** | Profile picker only, no password |
| **Daily Weight + 7-day EMA Trend** | High | Low | P1 | **Done** | Time-aware |
| **South Asian / Indian BMI & Waist Cutoffs + WHtR + Navy BF%** | High | Low | P1 | **Done** | Asian ≥23/≥25, ≥90M/≥80F, Global toggle |
| **Tape Measurements (Waist, Neck, Hip, Chest, Bicep L/R)** | High | Low | P1 | **Done** | Reliable anchor alongside photos |
| **4-Zone Photo Vault (Abs, Biceps, Full Body, Face) + Blur** | High | Medium | P1 | **Done** | IndexedDB storage, blur-by-default |
| **4-Zone Guided Scoring (0–10 → 0–100 Index)** | High | Low | P1 | **Done** | Unrated sliders are not saved as 5 |
| **Before / After Wipe Slider + Context-Mismatch Warning** | High | Medium | P1 | **Done** | Interactive drag slider + delta |
| **Historical Trend Charts + Recomposition Detector** | High | Low | P1 | **Done** | Weight EMA + 4-zone charts + auto banner |
| **JSON Export / Import Backup** | Medium | Low | P1 | **Done** | Includes images and habits; validated on import |
| **PWA (`manifest`, `sw.js`, `icon`) + `ErrorBoundary` + Capacitor Config** | High | Low | P1/P2 | **Partial** | Offline does not work; Android install not verified |
| **Dockerfile + GitHub Actions CI + `vercel.json`** | High (Skill) | Low | P2 | **Partial** | CI passed once; Docker build not verified |
| **FastAPI + Local Ollama Vision Service (`apps/ml`)** | High | Medium | P3/P4 | **Scaffold** | `/health` & `/analyze` ready; UI wiring pending |
| **Bug fixes (backup, dates, EMA, unrated scores, Docker, 320px test)** | **Very High** | Low | **P1.1** | **Partial** | Docker build not verified |
| **Storage interface + split `App.tsx`** | High | Medium | **P1.2** | Planned | Prerequisite for the API |
| **Backend `apps/api` (FastAPI + SQLite, accounts, photo files)** | **Very High** | High | **P1.3** | Planned | Localhost only |
| **Connect frontend + one-time import with images** | **Very High** | Medium | **P1.4** | Planned | |
| **Suggest Score (API → `apps/ml` → Ollama)** | High | Medium | **P1.4b** | **Partial** | Calls apps/ml directly; suggestions not stored separately |
| **docker-compose + E2E and pytest in CI** | High | Medium | **P1.4c** | Planned | |
| **Today Hub + Non-Zero Day Logger (≤ 2 taps)** | **Very High** | Low | **P1.5** | **Partial** | Habit buttons on the dashboard; no separate Today screen |
| **2/5/10-Min No-Equipment Micro-Menu (Joint-Friendly)** | High | Low | **P1.5** | Planned | Built for 100 kg+ beginners & low-energy days |
| **Mini-Milestones (3–4 kg Chunks + Non-Food Rewards)** | **Very High** | Low | **P1.5** | **Partial** | 4 kg steps; no rewards |
| **1-Tap Context Chips (Sodium/Sleep/Bloat/Walk/Rest)** | High | Low | **P1.5** | Planned | Explains overnight face puffiness & scale jumps |
| **Official Baseline vs Pump/Motivation Album Separation** | **Very High** | Low | **P1.5** | **Partial** | Field saved; trends do not filter on it |
| **Lens/Distance & Lighting Metadata + Capture Guide** | High | Low | **P1.5** | **Partial** | Camera field and mismatch warning; no lighting or guide |
| **Dysmorphia-Safe Toggles (Photo-Only, Hide BMI, Opt-Out Streaks)** | High | Low | **P1.5** | **Partial** | Photo-only toggle hides only some scores |
| **Ghost Camera Overlay (Live WebRTC + Opacity + Grid + Timer)** | **Very High** | Medium | **P1.5** | Planned | #1 requested photo feature on Reddit & X |
| **Compare Modes: Side-by-Side (Annotated) + Cross-Dissolve Fade** | High | Low | **P1.5** | **Done** | Wipe, side-by-side, fade |
| **Bulk Import + Retro-Crop Ghost Alignment** | High | Medium | **P1.5** | Planned | Smooth migration from phone camera roll |
| **On-Device Timelapse Export (WebM / GIF + Date/Weight Overlay)** | **Very High** | Medium | **P2** | Planned | Huge visual payoff & retention loop |
| **Playwright E2E + Mobile 320px/A11y Automated Checks** | High (Skill) | Medium | **P1.4c** | Planned | Production-grade CI confidence |
| **Capacitor Native Android Build (`.apk`/`.aab`, Biometric Lock)** | High | Medium | **P2/P3** | Planned | Native camera, fingerprint vault, reminders |
| **Hosted deployment (Postgres + RLS + Encrypted S3/R2)** | High (Scale) | High | **P3** | Planned | Only when you decide to deploy |
| **MediaPipe Pose / FaceMesh Auto-Alignment (Eye/Shoulder Lock)** | **Very High** | High | **P4 (MLOps)** | Planned | Eliminates head/body jitter in timelapses |
| **MAE/Spearman Eval Harness + model benchmark** | High | High | **P4 (MLOps)** | Planned | Small → large local VLMs, human-in-the-loop |

---

## 2. Explicit Non-Goals
- **Full calorie/food database:** Out of scope early; avoid competing with MacroFactor/MyFitnessPal.
- **Complex workout rep/set logger:** Micro-Menu serves beginners; free-text notes serve lifters.
- **Medical visceral-fat diagnosis:** Never claim MRI/CT equivalence.
- **Guilt-based streaks, red failure modals, social feeds, ads, or paywall traps.**
