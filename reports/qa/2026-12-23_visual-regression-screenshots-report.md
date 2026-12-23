# Visual Regression & Screenshot Audit Report

**Date:** 2026-12-23  
**Viewports Tested:** Desktop (`1280×800`) and Mobile (`320×640`)  
**Screenshots Directory:** `reports/qa/screenshots/` (`01-login-desktop.png` through `08-compare-320px.png`)  
**Responsive Check Artifact:** [responsive-320px.json](file:///Users/vijaikm/Documents/Other-AI-stuff/1c-in-progress/fitness-tracker/reports/qa/responsive-320px.json)

---

## 1. Visual Findings

| Screen / Viewport | Visual Check | Finding | Severity |
|---|---|---|---|
| **Login (`1280×800`)** | Clean card grid, crisp Warm Editorial palette | Pass | — |
| **Dashboard (`1280×800`)** | KPI cards, Face `Energetic (7.5/10)` badge, Weight EMA chart | 1) **Select text clipping** in Profile Settings (`Male (waist + ne...`, `South Asian / Ind...`) due to `150px` grid min-width.<br/>2) **Recharts line animation delay:** axes & grid render immediately, while line strokes animate in over ~1.5s (invisible in instant screenshot). | Medium / Minor |
| **Compare Face (`1280×800`)** | Wipe slider at 50%, `28.7/100` vs `53.3/100`, `Drowsy (2.5/10) → Energetic (7.5/10) · +5.0 / 10` | Clean alignment & high contrast | — |
| **Dashboard (`320×640`)** | Single-column stacking, `overflowDashboard: false` | Zero horizontal overflow; readable typography | — |
| **Compare (`320×640`)** | Blurred before/after slider, delta & Face Energy badge, `overflowCompare: false` | Zero horizontal overflow; clean mobile wrapping | — |

---

## 2. Recommended Visual Fixes
1. **Fix `<select>` label truncation:** Increase `.form-grid` column minimum from `150px` to `185px` (or shorten option text) in [styles.css](file:///Users/vijaikm/Documents/Other-AI-stuff/1c-in-progress/fitness-tracker/src/styles.css) / [App.tsx](file:///Users/vijaikm/Documents/Other-AI-stuff/1c-in-progress/fitness-tracker/src/App.tsx).
2. **Instant chart rendering:** Set `isAnimationActive={false}` on Recharts `<Line />` components so trend lines render instantaneously without animation lag on screenshot/low-power devices.
3. **Baseline snapshots:** Commit approved `reports/qa/screenshots/` (or Playwright `toHaveScreenshot()` baselines) once Phase 1.5 UI is finalized.
