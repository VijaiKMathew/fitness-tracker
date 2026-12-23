# Feature Analysis & Prioritization Matrix

**Version:** 0.2.0  
**Date:** 2026-12-23  
**Framework:** Value vs. Complexity across Phase 1 (MVP Done), Phase 1.5 (Ultimate Photo Studio & Lazy-Beginner UX), Phase 2 (DevOps/Android/Cloud), and Phase 3–4 (Scale & MLOps).

---

## 1. Complete Feature Matrix

| Feature | User Value | Effort | Phase | Status | Notes |
|---|---|---|---|---|---|
| **Local Multi-User Login + 3 Seeded Dummy Users** | High | Low | P1 | **Done** | `Arjun`, `Priya`, `Karthik` + create user |
| **Daily Weight + 7-day EMA Trend** | High | Low | P1 | **Done** | Solves #1 scale-noise pain point |
| **South Asian / Indian BMI & Waist Cutoffs + WHtR + Navy BF%** | High | Low | P1 | **Done** | Asian ≥23/≥25, ≥90M/≥80F, Global toggle |
| **Tape Measurements (Waist, Neck, Hip, Chest, Bicep L/R)** | High | Low | P1 | **Done** | Reliable anchor alongside photos |
| **4-Zone Photo Vault (Abs, Biceps, Full Body, Face) + Blur** | High | Medium | P1 | **Done** | IndexedDB storage, blur-by-default |
| **4-Zone Guided Scoring (0–10 → 0–100 Index)** | High | Low | P1 | **Done** | Creates labeled ground truth for ML |
| **Before / After Wipe Slider + Context-Mismatch Warning** | High | Medium | P1 | **Done** | Interactive drag slider + delta |
| **Historical Trend Charts + Recomposition Detector** | High | Low | P1 | **Done** | Weight EMA + 4-zone charts + auto banner |
| **JSON Export / Import Backup** | Medium | Low | P1 | **Done** | Zero lock-in, easy migration |
| **PWA (`manifest`, `sw.js`, `icon`) + `ErrorBoundary` + Capacitor Config** | High | Low | P1/P2 | **Done** | Installable on Android Chrome |
| **Dockerfile + GitHub Actions CI + `vercel.json`** | High (Skill) | Low | P2 | **Done (Local)** | Ready; **no remote deploy yet** |
| **FastAPI + Local Ollama Vision Service (`apps/ml`)** | High | Medium | P3/P4 | **Scaffold** | `/health` & `/analyze` ready; UI wiring pending |
| **Today Hub + Non-Zero Day Logger (≤ 2 taps)** | **Very High** | Low | **P1.5** | Planned | Core lazy/beginner adherence engine |
| **2/5/10-Min No-Equipment Micro-Menu (Joint-Friendly)** | High | Low | **P1.5** | Planned | Built for 100 kg+ beginners & low-energy days |
| **Mini-Milestones (3–4 kg Chunks + Non-Food Rewards)** | **Very High** | Low | **P1.5** | Planned | *Happy Scale* pattern tracked on 7-day EMA |
| **1-Tap Context Chips (Sodium/Sleep/Bloat/Walk/Rest)** | High | Low | **P1.5** | Planned | Explains overnight face puffiness & scale jumps |
| **Official Baseline vs Pump/Motivation Album Separation** | **Very High** | Low | **P1.5** | Planned | Keeps hype shots from skewing trend charts |
| **Lens/Distance & Lighting Metadata + Capture Guide** | High | Low | **P1.5** | Planned | Flags close-up front-camera face distortion |
| **Dysmorphia-Safe Toggles (Photo-Only, Hide BMI, Opt-Out Streaks)** | High | Low | **P1.5** | Planned | Prevents obsessive checking & streak anxiety |
| **Ghost Camera Overlay (Live WebRTC + Opacity + Grid + Timer)** | **Very High** | Medium | **P1.5** | Planned | #1 requested photo feature on Reddit & X |
| **Compare Modes: Side-by-Side (Annotated) + Cross-Dissolve Fade** | High | Low | **P1.5** | Planned | Subtle recomp & debloat detection |
| **Bulk Import + Retro-Crop Ghost Alignment** | High | Medium | **P1.5** | Planned | Smooth migration from phone camera roll |
| **On-Device Timelapse Export (WebM / GIF + Date/Weight Overlay)** | **Very High** | Medium | **P2** | Planned | Huge visual payoff & retention loop |
| **Playwright E2E + Mobile 320px/A11y Automated Checks** | High (Skill) | Medium | **P2** | Planned | Production-grade CI confidence |
| **Capacitor Native Android Build (`.apk`/`.aab`, Biometric Lock)** | High | Medium | **P2/P3** | Planned | Native camera, fingerprint vault, reminders |
| **Git Repo Init + Cloud API (Postgres + RLS + Encrypted S3/R2)** | High (Scale) | High | **P3** | Planned | Multi-device sync & multi-app platform |
| **MediaPipe Pose / FaceMesh Auto-Alignment (Eye/Shoulder Lock)** | **Very High** | High | **P4 (MLOps)** | Planned | Eliminates head/body jitter in timelapses |
| **Ollama Vision UI Integration + MAE/Spearman Eval Harness** | High | High | **P4 (MLOps)** | Planned | Small → large local VLMs, human-in-the-loop |

---

## 2. Explicit Non-Goals
- **Full calorie/food database:** Out of scope early; avoid competing with MacroFactor/MyFitnessPal.
- **Complex workout rep/set logger:** Micro-Menu serves beginners; free-text notes serve lifters.
- **Medical visceral-fat diagnosis:** Never claim MRI/CT equivalence.
- **Guilt-based streaks, red failure modals, social feeds, ads, or paywall traps.**
