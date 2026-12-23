# Issue Tracker (Live)

Tracks every bug, UX issue, and edge case discovered during development, testing, and review — along with its root cause and fix. Updated automatically as new issues are found or resolved.

| ID | Date | Area | Issue / Symptom | Root Cause | Resolution / Status |
|---|---|---|---|---|---|
| `ISS-001` | 2026-12-23 | Storage / Auth | Switching demo users could overwrite the next user's `localStorage` | Persist `useEffect` ran before load `useEffect` settled | **Fixed** — guarded persistence with `loadedUserRef` |
| `ISS-002` | 2026-12-23 | PWA | Stale `index.html` after deploy could reference old JS chunk hashes | Cache-first strategy in `public/sw.js` | **Fixed** — switched HTML/navigation requests to network-first |
| `ISS-003` | 2026-12-23 | Accessibility | `Import JSON` hidden input inside `<label>` skipped by keyboard Tab | Non-interactive label wrapper | **Fixed** — replaced with `<button>` calling `importInputRef.current?.click()` |
| `ISS-004` | 2026-12-23 | Visual / Responsive | Profile `<select>` labels truncated (`Male (waist + ne...`) | `.form-grid` min column width was `150px` | **Fixed** — widened min width to `185px` (`min(185px, 100%)`) |
| `ISS-005` | 2026-12-23 | Visual / Charts | Recharts line strokes absent in instant screenshots | Default ~1.5s line entry animation | **Fixed** — set `isAnimationActive={false}` |
| `ISS-006` | 2026-12-23 | ML Service | Browser requests to `localhost:8001` blocked by CORS | Missing `CORSMiddleware` in `apps/ml/main.py` | **Fixed** — added CORS + `parse_clamped_scores()` |
| `ISS-007` | 2026-12-23 | Security | Unvalidated image/JSON uploads & raw `502` exception strings | No MIME/size guards on client or ML payload cap | **Fixed** (`f270126`) — enforced caps + schema validation + HTTP security headers |
| `ISS-008` | 2026-12-23 | CI / E2E | Account-mode E2E failed intermittently after `page.reload()` | Reloaded immediately before API save completed | **Fixed** (`44712f8`) — waited for `81.5 kg` confirmation before reload |
| `ISS-009` | 2026-12-23 | Local AI | `moondream` returned `0.6–0.9` instead of `0–10` rubric scores | Ambiguous prompt scale + tiny model capacity | **Fixed** (`44712f8` + `qwen2.5vl:3b`) — bumped to `rubric-v2` and switched to `qwen2.5vl:3b` |
| `ISS-010` | 2026-12-23 | Container Build | First `podman build` failed inside `RUN npm ci` | Transient npm timeout during parallel `moondream` download | **Fixed** — retry succeeded in `28s` (`localhost/fitness-tracker:latest`) |
| `ISS-011` | 2026-12-23 | Privacy | `BulkImport` & `CameraStudio` ghost overlay bypassed `"Photos Blurred"` | `blur` prop not threaded into those components | **Fixed** — passed `blur` and applied `.blurred` class |
| `ISS-012` | 2026-12-23 | Accessibility / Contrast | Raw weight chart line `#9ca3af` failed WCAG 3:1 (`2.54:1`) | Cool gray stroke too light on `#ffffff` | **Fixed** — darkened to warm `#6b6760` (`5.62:1`) and `--warn` to `#92400e` (`6.37:1`) |
| `ISS-013` | 2026-12-23 | Demo Data | Images not loaded under `Arjun` profile | Browser had old `physiquelog_seeded_v1` flag cached without new synthetic IDs | **Fixed** — updated `ensureSeedUsers()` in `src/storage/db.ts` to backfill missing images and refresh stale demo metadata |
| `ISS-014` | 2026-12-23 | E2E / Seed Drift | 4 demo E2E assertions fail (`Expected: 6, Received: 20` photos) & backup restore rejected `/synthetic/` paths | `syntheticSeed.json` expanded `arjun` to 20 synthetic photos using `/synthetic/` paths | **Fixed** — updated demo E2E expectations and allowed `/synthetic/` local paths in `parseBackup()` |
| `ISS-015` | 2026-12-23 | Lint | 6 `react-hooks/set-state-in-effect` warnings in `BulkImport`, `CameraStudio`, `Timelapse`, `useUserData` | Resetting state inside `useEffect` | **Open** — refactor to derived state / key-based resets in a future cleanup pass |
| `ISS-016` | 2026-12-23 | ML Eval | `qwen2.5vl:3b` only smoke-tested on synthetic screenshot | No real consented user-rated photo dataset yet | **Open** — run `apps/ml/eval.py` once 30+ real check-ins per zone are rated |
