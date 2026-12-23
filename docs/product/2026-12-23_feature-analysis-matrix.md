# Feature Analysis & Prioritization Matrix

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Framework:** value against effort. Status describes branch `all-phases` (not merged). Phase detail: [architecture and phased plan](../engineering/2026-12-23_architecture-and-production-plan.md).

---

## 1. Complete Feature Matrix

| Feature | User Value | Effort | Phase | Status | Notes |
|---|---|---|---|---|---|
| **Local Multi-User Login + 3 Seeded Dummy Users** | High | Low | P1 | **Done** | Real accounts; demo profiles remain |
| **Daily Weight + 7-day EMA Trend** | High | Low | P1 | **Done** | Time-aware |
| **South Asian / Indian BMI & Waist Cutoffs + WHtR + Navy BF%** | High | Low | P1 | **Done** | Asian ≥23/≥25, ≥90M/≥80F, Global toggle |
| **Tape Measurements (Waist, Neck, Hip, Chest, Bicep L/R)** | High | Low | P1 | **Done** | Reliable anchor alongside photos |
| **4-Zone Photo Vault (Abs, Biceps, Full Body, Face) + Blur** | High | Medium | P1 | **Done** | Server files or browser storage |
| **4-Zone Guided Scoring (0–10 → 0–100 Index)** | High | Low | P1 | **Done** | Unrated sliders are not saved as 5 |
| **Before / After Wipe Slider + Context-Mismatch Warning** | High | Medium | P1 | **Done** | Interactive drag slider + delta |
| **Historical Trend Charts + Recomposition Detector** | High | Low | P1 | **Done** | Weight EMA + 4-zone charts + auto banner |
| **JSON Export / Import Backup** | Medium | Low | P1 | **Done** | Includes images and habits; validated on import |
| **PWA (`manifest`, `sw.js`, `icon`) + `ErrorBoundary` + Capacitor Config** | High | Low | P1/P2 | **Partial** | Offline does not work; Android not built |
| **Dockerfile + GitHub Actions CI + `vercel.json`** | High (Skill) | Low | P2 | **Partial** | Compose and new CI not run |
| **FastAPI + Local Ollama Vision Service (`apps/ml`)** | High | Medium | P3/P4 | **Built** | Never run with a real model |
| **Bug fixes (backup, dates, EMA, unrated scores, Docker, 320px test)** | **Very High** | Low | **P1.1** | **Done** | |
| **Storage interface + split `App.tsx`** | High | Medium | **P1.2** | **Done** | On all-phases |
| **Backend `apps/api` (FastAPI + SQLite, accounts, photo files)** | **Very High** | High | **P1.3** | **Done** | On all-phases |
| **Connect frontend + one-time import with images** | **Very High** | Medium | **P1.4** | **Done** | On all-phases |
| **Suggest Score (API → `apps/ml` → Ollama)** | High | Medium | **P1.4b** | **Built** | Mocked model only |
| **docker-compose + E2E and pytest in CI** | High | Medium | **P1.4c** | **Partial** | Written, not run |
| **Today Hub + Non-Zero Day Logger (≤ 2 taps)** | **Very High** | Low | **P1.5** | **Done** |  |
| **2/5/10-Min No-Equipment Micro-Menu (Joint-Friendly)** | High | Low | **P1.5** | **Built** |  |
| **Mini-Milestones (3–4 kg Chunks + Non-Food Rewards)** | **Very High** | Low | **P1.5** | **Done** | Reward label; no roadmap view |
| **1-Tap Context Chips (Sodium/Sleep/Bloat/Walk/Rest)** | High | Low | **P1.5** | **Done** | No explanatory note |
| **Official Baseline vs Pump/Motivation Album Separation** | **Very High** | Low | **P1.5** | **Done** | Trends use official only |
| **Lens/Distance & Lighting Metadata + Capture Guide** | High | Low | **P1.5** | **Partial** | Text tip only |
| **Dysmorphia-Safe Toggles (Photo-Only, Hide BMI, Opt-Out Streaks)** | High | Low | **P1.5** | **Done** | No discreet mode |
| **Ghost Camera Overlay (Live WebRTC + Opacity + Grid + Timer)** | **Very High** | Medium | **P1.5** | **Done** | Real camera untested |
| **Compare Modes: Side-by-Side (Annotated) + Cross-Dissolve Fade** | High | Low | **P1.5** | **Done** | Wipe, side-by-side, fade |
| **Bulk Import + Retro-Crop Ghost Alignment** | High | Medium | **P1.5** | **Done** |  |
| **On-Device Timelapse Export (WebM / GIF + Date/Weight Overlay)** | **Very High** | Medium | **P2** | **Done** | WebM only |
| **Playwright E2E + Mobile 320px/A11y Automated Checks** | High (Skill) | Medium | **P1.4c** | **Partial** | 12 E2E incl. 320px; no a11y checks |
| **Capacitor Native Android Build (`.apk`/`.aab`, Biometric Lock)** | High | Medium | **P2/P3** | **Not built** |  |
| **Hosted deployment (Postgres + RLS + Encrypted S3/R2)** | High (Scale) | High | **P3** | **Excluded** | Until you decide |
| **MediaPipe Pose / FaceMesh Auto-Alignment (Eye/Shoulder Lock)** | **Very High** | High | **P4 (MLOps)** | **Not built** |  |
| **MAE/Spearman Eval Harness + model benchmark** | High | High | **P4 (MLOps)** | **Partial** | Harness built; no results, no benchmark |

---

## 2. Explicit Non-Goals
- **Full calorie/food database:** Out of scope early; avoid competing with MacroFactor/MyFitnessPal.
- **Complex workout rep/set logger:** Micro-Menu serves beginners; free-text notes serve lifters.
- **Medical visceral-fat diagnosis:** Never claim MRI/CT equivalence.
- **Guilt-based streaks, red failure modals, social feeds, ads, or paywall traps.**
