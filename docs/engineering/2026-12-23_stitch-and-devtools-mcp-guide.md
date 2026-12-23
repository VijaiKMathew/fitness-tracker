# Using Stitch MCP & Chrome DevTools MCP to Improve PhysiqueLog

**Date:** 2026-12-23  
**Goal:** Concrete, repeatable workflow combining **Stitch MCP** (design systems & UI generation) and **Chrome DevTools MCP** (live debugging, accessibility, performance, and memory audits) to upgrade **PhysiqueLog** without losing its Warm Editorial Minimalism identity.

---

## 1. How the Two MCPs Complement Each Other

```mermaid
flowchart LR
  D["DESIGN.md<br/>(Warm Editorial tokens)"] --> S["Stitch MCP<br/>(Design System + Screen Variants)"]
  S --> C["React + TS Code<br/>(src/features/*)"]
  C --> DT["Chrome DevTools MCP<br/>(A11y, Console, Network, Perf, Memory)"]
  DT -->|"Fix contrast, layout, leaks, LCP"| C
```

- **Stitch MCP = Before you code** (explore layouts, standardize tokens, generate accessible mobile/desktop variants from `DESIGN.md`).
- **Chrome DevTools MCP = After you code** (verify real rendered DOM, WCAG contrast, keyboard focus order, API/CORS/cookie behavior, memory leaks on photo uploads, and `320px` responsiveness).

---

## 2. Stitch MCP Workflow for PhysiqueLog

### Available Tools
- Design system: `create_project`, `upload_design_md`, `create_design_system_from_design_md`, `apply_design_system`, `list_design_systems`
- Screens & iteration: `generate_screen_from_text`, `generate_variants`, `edit_screens`, `get_screen`, `list_screens`, `download_file`

### Step-by-Step Implementation Plan
1. **Create a PhysiqueLog Stitch project:** call `create_project` named `"PhysiqueLog"`.
2. **Import your existing tokens (do not overwrite them):** call `upload_design_md` + `create_design_system_from_design_md` using [DESIGN.md](../../DESIGN.md) (`#F7F6F2` warm off-white, `#1F5F4A` forest green accent, hairline borders, `tabular-nums`).
3. **Generate high-impact screen variants:**
   - **Today Hub (`320px` mobile & desktop):** Test a calmer card hierarchy showing *1 Non-Zero Day CTA*, *Mini-Milestone progress bar*, *last 7 days strip*, and *South Asian guidance card*.
   - **Capture Studio:** Explore a cleaner viewfinder layout with the **Ghost Overlay opacity slider**, **3s/5s/10s timer**, and `Official vs. Pump/Motivation` toggle.
   - **Compare Studio:** Explore cleaner **Wipe / Side-by-Side / Cross-Dissolve** controls and the **Face Energy (`Drowsy` → `Active` → `Energetic`)** transition badge.
4. **Apply design system consistently:** run `apply_design_system` across all screens so typography, spacing, and button radii stay uniform.
5. **Implement the winning layout in React:** export/download screen references (`get_screen` / `download_file`) and translate only the improved layout/spacing into `src/features/*.tsx` and `src/styles.css`.

---

## 3. Chrome DevTools MCP Workflow for PhysiqueLog

### Relevant Skills (Installed via Plugin)
- `a11y-debugging` — semantic HTML, ARIA labels, focus states, keyboard-only navigation, `44px` tap targets, color contrast.
- `cookie-debugging` — `SameSite`, session cookies, and `401/403` diagnosis for `apps/api` (`POST /api/auth/login`, `/api/auth/change-password`).
- `memory-leak-debugging` — heap snapshots for IndexedDB photo loading, `<canvas>` crops in `BulkImport.tsx`, and `MediaRecorder` blobs in `Timelapse.tsx`.
- `chrome-devtools` — live DOM, console errors, failed network requests, and throttling.

### Step-by-Step Verification Checklist
1. **Start app locally:** `npm run dev` (and `npm run api` when testing account mode).
2. **Accessibility pass (`a11y-debugging`):**
   - Verify keyboard-only `Tab` flow across **Today → Capture → Compare → Vault → Log → Trends → Settings drawer**.
   - Check contrast of `--text-muted` (`#5F5D57`) on `--surface` (`#FFFFFF`) and `--accent` (`#1F5F4A`) badges.
   - Confirm every button, chip, and `<input>` has an accessible label and ≥ `44px` tap target on `320px`.
3. **Auth & Cookie pass (`cookie-debugging`):**
   - Sign in, change password, reload, and inspect `Set-Cookie` / `Cookie` headers on `/api/auth/me` and `/api/photos/*`.
   - Confirm cross-origin refusals (`403`) behave cleanly without exposing stack traces.
4. **Memory & Performance pass (`memory-leak-debugging`):**
   - Take a heap snapshot, upload/delete 5 large photos + generate a timelapse in `Timelapse.tsx`, force GC, and take a second snapshot.
   - Confirm `URL.createObjectURL` blobs and detached `<canvas>` / `<img>` nodes are released cleanly.
   - Check Largest Contentful Paint (LCP) and verify `Trends.tsx` (`recharts` chunk) only loads when opening the **Trends** tab.

---

## 4. Recommended Next Execution Order
1. **First (Quick win, 10 min):** Run a live **Chrome DevTools MCP** `a11y` + `network` audit against `http://127.0.0.1:5173/` and fix any focus/contrast/layout issues found.
2. **Second (Visual upgrade, 20 min):** Create the **PhysiqueLog** Stitch project from `DESIGN.md` and generate 2–3 mobile-first variants for **Today**, **Capture**, and **Compare**.
3. **Third (Code & verify):** Implement the selected Stitch layout improvements in `src/features/*`, then re-run **Vitest**, **ESLint**, **Playwright E2E**, and **Chrome DevTools MCP**.
