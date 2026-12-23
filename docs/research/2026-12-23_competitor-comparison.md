# Competitor Comparison — PhysiqueLog vs. Market

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Scope:** Side-by-side comparison of **PhysiqueLog** against popular weight-trend, macro, 3D scan, and AI progress-photo apps.

---

## 1. Feature Comparison Matrix

| Feature | **PhysiqueLog (Ours)** | **Happy Scale / Libra** | **MacroFactor** | **MyFitnessPal / Lose It!** | **MeThreeSixty** | **GainFrame / ProgressLens** |
|---|---|---|---|---|---|---|
| **Weight Trend (7-day EMA)** | Yes (built-in) | Best-in-class | Best-in-class | Basic / raw | No | Limited |
| **South Asian BMI & Waist Cutoffs** | **Yes** (≥ 23 / ≥ 25, ≥ 90 cm M / ≥ 80 cm F) | No (global only) | No (global only) | No (global only) | No | No |
| **WHtR Visceral-Fat Proxy** | **Yes** (honest proxy) | No | No | No | Partial | Often overclaimed |
| **4-Zone Photo Metrics** (Abs, Biceps, Full Body, Face) | **Yes** (0–10 rubric → 0–100 index) | No | No | No | No (3D avatar only) | Partial (muscle-group focus) |
| **Before / After Slider** | **Yes** (context-mismatch warning) | No | Basic gallery | Basic / paywalled | Avatar compare | Yes |
| **Capture Context Tags** (`morning_fasted` vs `post_workout_pump`) | **Yes** | No | No | No | No | Rarely |
| **Privacy & Local-First Storage** | **100% local** (IndexedDB, blur-by-default) | Local / device | Cloud | Cloud (ads/tracking) | Cloud | Cloud |
| **AI / Vision Scoring** | Phase 4: **local Ollama Vision** (small → large) | No | No | No | 3D scan ML | Cloud AI (paid) |
| **Calorie / Macro Tracking** | No (non-goal for MVP) | No | **Best-in-class** | **Best-in-class** | No | No |
| **Cost / Lock-in** | **Free, open, JSON export/import** | Cheap / freemium | Paid subscription | Freemium (heavy ads) | Freemium | Paid subscription |
| **Production / MLOps Learning Value** | **High** (TS, Vitest, Docker, CI/CD, FastAPI+Ollama) | N/A | N/A | N/A | N/A | N/A |

---

## 2. Where PhysiqueLog Wins Now
1. **Tailored for South Asian body composition:** Uses Asian/Indian BMI (≥ 23 overweight, ≥ 25 obese) and waist cutoffs (≥ 90 cm male / ≥ 80 cm female) instead of Western defaults.
2. **Unique 4-Zone visual tracking:** Tracks **Abs** (bloating + definition), **Biceps** (size + veins + separation), **Full Body**, and **Face** (chubbiness + jawline + puffiness) with standardized trends.
3. **Maximum privacy & zero subscription:** Body photos never leave the browser in Phase 1; blur mode is on by default.
4. **Honest science:** Never claims a smartphone photo directly measures internal visceral fat.

---

## 3. Where Competitors Are Ahead (Roadmap Opportunities)
- **Live Ghost Camera Overlay:** Native apps align new photos over previous ones (Phase 2 priority).
- **Ecosystem integrations:** Apple Health / Google Fit sync, food/macro logging (deliberate non-goal for MVP).
- **Automated AI scoring:** GainFrame/ProgressLens use cloud AI; Phase 3/4 **FastAPI + local Ollama Vision** closes that gap privately without third-party servers.
