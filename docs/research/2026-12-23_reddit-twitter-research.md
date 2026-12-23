# Reddit & X/Twitter User Research Findings

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Scope:** Qualitative synthesis of recurring pain points, workarounds, and wishlists from `r/loseit`, `r/CICO`, `r/beginnerfitness`, `r/MacroFactor`, `r/QuantifiedSelf`, and X/Twitter AI fitness app discussions.

---

## 1. Summary of Community Signals

| Theme | What Users Complain About | What Works / What They Want |
|---|---|---|
| **Weight Fluctuations** | Daily water/sodium spikes cause users to quit | **7-day moving average (EMA)** smoothing (*Happy Scale*, *Libra*) |
| **Body Fat % Accuracy** | Consumer smart scales (BIA) jump 2–4% day-to-day | Pair scale trends with **tape measurements** + **Navy formula** + **visual photos** |
| **Progress Photos** | Buried in calorie apps, paywalled comparisons, messy camera rolls | **Ghost overlay** for alignment, **before/after slider**, side-by-side matrix |
| **Privacy & Trust** | Fear of body photos leaking or showing up in shared galleries | **Blur-by-default**, passcode/biometric lock, **local-first** option |
| **App Fragmentation** | Separate apps for weight, workouts, measurements, and photos | Single unified timeline that highlights **body recomposition** |
| **Visceral Fat Claims** | Skepticism toward apps claiming exact visceral fat from a photo | Honest proxies: **Waist-to-Height Ratio (WHtR)**, abdominal girth, bloating notes |

---

## 2. Competitor Gaps (Opportunity Map)

| App Category | Examples | Strength | Gap This App Fills |
|---|---|---|---|
| **Weight Trend** | Happy Scale, Libra | Excellent smoothing & rate-of-loss | No photo comparison or muscle-zone scoring |
| **Macro + Check-ins** | MacroFactor | Great trends + basic photo gallery | No ghost overlay, no 4-zone sub-metrics |
| **Photo Comparison** | ProgressLens, GainFrame, PhotoJourney | Good side-by-side/sliders | Often subscription-gated; limited MLOps/export transparency |
| **3D Body Scans** | MeThreeSixty | Camera-shy avatar + circumferences | No vascularity/abs/face-puffiness tracking |

---

## 3. Implications for Our Product

1. **Always show trend over raw noise:** Weight and every photo zone get a smoothed trend line alongside individual check-ins.
2. **Standardize capture conditions:** Tag every photo with lighting (`same_room`, `natural`, `gym`), time (`morning_fasted`, `evening`), and muscle state (`cold`, `post_workout_pump`).
3. **Never fake clinical certainty:** Label visual metrics as *indices / estimates* and use WHtR (< 0.50 target) as the primary non-imaging visceral-fat proxy.
4. **Own your data:** One-click JSON export/import from day one so the user is never locked in.
