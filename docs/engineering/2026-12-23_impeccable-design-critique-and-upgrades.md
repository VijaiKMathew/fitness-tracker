# Impeccable & Unslop Design Critique + Upgrade Record

**Date:** 2026-12-23  
**Method:** Dual-agent critique (Assessment A: independent design review · Assessment B: deterministic detector & WCAG audit)  
**Baseline Score:** **22 / 40** (55% — Acceptable; *authored product soul wrapped in a wireframe shell*)  
**Archive Snapshot:** [2026-12-23T14-45-46Z__src-app-tsx.md](../../.impeccable/critique/2026-12-23T14-45-46Z__src-app-tsx.md)

---

## 1. Key Baseline Findings

| Area | Finding | Severity |
|---|---|---|
| **Shell & Layout** | Centered `1120px` stack with 6 boxy horizontal tabs and no desktop sidebar rail | P1 |
| **Typography** | Generic `system-ui` body + heavy `700` KPIs + uppercase tracked `th` | P1 |
| **Privacy Leaks** | `BulkImport` and `CameraStudio` ghost overlay bypassed `"Photos Blurred"`; `discreetMode` left `"Vault"` and filenames exposed | P1 |
| **Compare Ergonomics** | `.compare-stage` was not pointer-draggable; dead range slider stayed in Tab order during `side_by_side` | P1 |
| **Trends & Contrast** | Raw weight line `#9ca3af` (**2.54:1**) failed WCAG 3:1 non-text AA; Face chart used `×10` without a secondary axis; borderline `#b45309` on `#fef3c7` (**4.51:1**) | P1 |
| **Capture / Today Friction** | 16–22 controls on `Capture` with rubric expanded by default; no quick weigh-in on `Today`; text checkmarks inside habit buttons | P2 |

---

## 2. Upgrades Implemented (`1A, 2A, 3A, 4A`)

1. **Local Editorial Typography (`@fontsource`, zero CDN):** Bundled **Newsreader** (`400`, `500`) for headings/hero KPIs and **DM Sans** (`400`, `500`, `600`) for UI & tabular metrics.
2. **Single-DOM Desktop Sidebar Rail (`>=1024px`):** Sticky `228px` left sidebar with custom `<BrandMark />` (from `public/icon.svg`), `:hover`/`:active`/`:focus-visible` states, `::selection` & `caret-color`, keyboard shortcuts (`1–6` views, `b` privacy blur), styled `<progress>`, and fuller `discreetMode` masking (`Gallery`, `Hidden`, `Local only`).
3. **5-Second `Today` Launchpad:** Editorial date header, inline **Quick Weigh-in (`±0.1 kg` stepper + 1-tap save)**, clean 7-day dot matrix, and `"This week's note"` copy.
4. **Privacy Blur Fixes:** Threaded `blur` into `CameraStudio` ghost overlays and `BulkImport` crop previews; collapsed `"Rate it now (optional)"` inside `Capture`.
5. **Direct-Drag `Compare` Studio:** Pointer-draggable `.compare-stage`, range slider hidden in `side_by_side`, and descriptive zone/date `alt` text.
6. **High-Contrast `Trends` Charts:** Warm `#6b6760` raw weight line (**5.62:1**), target weight `ReferenceLine`, dual `YAxis` (`0–10` right axis) + `Legend` on Face chart, warning ink darkened to `#92400e` (**6.37:1** on `#fef3c7`), and `"Body Log"` → `"Log"` fix.

---

## 3. Verification Summary

- `npm run typecheck` — passed (0 errors)
- `npm run lint` — passed (0 errors, 6 pre-existing `react-hooks` warnings)
- `npm test` — **28/28 passed**
- `npm run build` — passed (`index` `235.41 kB`, `Trends` code-split `412.18 kB`, fonts bundled locally)
- `npm run test:e2e` — **8/12 passed** (`320px` overflow across all sections, account mode, camera studio, bulk import, and AI suggestion all passed). The 4 demo-mode assertion diffs (`Expected: 6, Received: 20`) come from the expanded untracked `src/storage/syntheticSeed.json` (`arjun` now has 20 synthetic photos).
