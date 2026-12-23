# PhysiqueLog — Product Specification

**Version:** 0.5.0  
**Date:** 2026-12-23  
**Status:** Phase 1 is built as a frontend-only prototype. **Next:** bug fixes and a localhost backend (P1.1 to P1.4), then Phase 1.5 (Photo Studio + Lazy-Beginner UX). Order and acceptance criteria: [architecture plan](../engineering/2026-12-23_architecture-and-production-plan.md). Visual walkthrough: [app guide](../2026-12-23_app-guide.html).

---

## 1. Product Vision & Community Foundation

Synthesized from extensive Reddit & X/Twitter research ([deep research report](../research/2026-12-23_deep-research-photo-tracking-and-lazy-ux.md)):
- **Primary Differentiator:** Privacy-first, **4-zone image progress tracker** (**Abs**, **Biceps**, **Full Body**, **Face**) built around scientific consistency (ghost overlay, lighting/lens/pump tagging, wipe/side-by-side/fade/timelapse comparison) and honest proxies for South Asian body composition.
- **Secondary Differentiator:** **Anti-guilt, beginner & "too lazy to exercise" UX** inspired by *Happy Scale* (mini-milestones), *MacroFactor* (adherence-neutral tone), *Gentler Streak* (valid rest days), and *Finch* (opt-out streaks & tiny wins).
- **Scientific Reality Check (Visceral Fat):** MRI/CT are required to measure internal visceral adipose tissue (VAT). Smartphone photos and BIA smart scales **cannot** measure VAT directly. PhysiqueLog tracks **Waist-to-Height Ratio (WHtR < 0.50 target)**, **South Asian waist cutoffs** (`≥ 90 cm` male / `≥ 80 cm` female), and **visual bloating/subcutaneous proxies**, always labeled as *estimates / visual indices*.
- **South Asian / Indian Clinical Defaults:** Asian BMI (`18.5–22.9` normal, `23.0–24.9` overweight, `≥ 25.0` obese I, `≥ 30.0` obese II). Default starter profile: Male, age 32, 166 cm, 100 kg baseline (with toggle for Global WHO and Female U.S. Navy equations).

---

## 2. Information Architecture (6 Calm Sections + Settings Drawer)

Designed for zero overwhelm on mobile (`320px+`, bottom tab bar) and desktop (horizontal tabs):

| Section | Core Job | Beginner / Lazy-Friendly Design | Status |
|---|---|---|---|
| **1. Today (Home)** | Answer *"what is the ONE tiny thing I can do today?"* | Non-Zero Day check-in (≤ 2 taps), active Mini-Milestone bar (e.g., `100 → 96 kg`), 7-day EMA weight, 2/5/10-min No-Equipment Micro-Menu, gentle Rest Day option | Partial (`Dashboard` done; `Non-Zero`, `Milestones`, `Micro-Menu` planned in P1.5) |
| **2. Capture** | Take or import consistent, distortion-free progress photos | Zone picker, **Official vs Pump/Motivation** album tag, **Ghost Overlay** (opacity slider), grid/level, 3s/5s/10s timer, lens/distance tip (`rear_distance` vs `front_close`), bulk import & retro-crop | Partial (`Upload + Rubric` done; `Ghost Camera`, `Timer`, `Album Type`, `Bulk Import` planned in P1.5) |
| **3. Compare** | Prove real visual progress beyond scale noise | **Wipe Slider**, **Side-by-Side** (with date/weight/waist badge), **Cross-Dissolve Fade**, **Timelapse preview/export (WebM/GIF)**, gentle context/lens mismatch banner | Partial (`Wipe Slider + mismatch warning` done; `Side-by-Side`, `Fade`, `Timelapse` planned in P1.5) |
| **4. Vault** | Private, organized photo history | Multi-album filter (`Official Baseline` vs `Pump / Motivation`), zone filter, **blur-by-default**, optional **Photo-Only Mode** (hide scores) | Partial (`Zone gallery + blur` done; `Album filter`, `Photo-Only` planned in P1.5) |
| **5. Log** | 10-second body & context logging | Metric (`kg`, `cm`) weight + tape measurements + 1-tap context chips (`Morning Fasted`, `High Sodium`, `Low Sleep`, `Walked`, `Bloated`, `Rest Day`) | Partial (`Weight/tape/notes` done; `1-tap chips` planned in P1.5) |
| **6. Trends & Milestones** | Long-term signal without emotional spikes | 7-day EMA weight chart, 4-zone trend charts, **Mini-Milestone roadmap** (3–4 kg chunks + optional non-food rewards), **Recomposition Detector**, correlation notes | Partial (`EMA + 4-zone charts + Recomp Detector` done; `Milestones + correlation` planned in P1.5) |
| **Account** | Real sign-up and sign-in, private per-user data | Email + password, sign out, export everything, delete account | Planned in P1.3–P1.4 (today: profile picker without a password) |
| **Settings Drawer** | Safe configuration & data ownership | Multi-user switcher, South Asian/Global cutoffs, **Dysmorphia-Safe toggles** (hide BMI/weight, opt-out streaks, 2–4 wk cadence), JSON export/import, Local Ollama Vision endpoint | Partial (`Profile + Blur` done; `profile picker` and `JSON backup` have gaps; `Dysmorphia-Safe toggles + Ollama settings` planned in P1.5/P4) |

---

## 3. Core Metrics & 4-Zone Photo Rubric

### A. Non-Image Metrics
- **Body Weight (`kg`)** → 7-day EMA moving average + weekly trend rate.
- **Height (`cm`) & BMI (`kg/m²`)** → South Asian or Global WHO status classification.
- **WHtR** (`waist / height`) → Primary non-imaging visceral-fat proxy (target `< 0.50`; at `166 cm`, waist `< 83 cm`).
- **U.S. Navy Body Fat %** → Male (`waist, neck, height`) & Female (`waist, hip, neck, height`).
- **Tape Measurements (`cm`)** → Waist, Neck, Hip (optional), Chest, Bicep L/R, Thigh (future).
- **Mini-Milestones** → Auto-split total target (e.g., `100 → 68 kg`) into 8–10 manageable **3–4 kg checkpoints** tracked against the **7-day EMA trend**, never raw water-weight dips.

### B. Image-Based 4-Zone Rubric (0–10 → 0–100 Composite)
Full formulas & anchors: [4-Zone Photo Metric Rubric](2026-12-23_four-zone-metric-rubric.md).
- **Abs (`abs`):** Subcutaneous Leanness (30%), Bloating (20%, inverted), Six-Pack Definition (30%), Lower-Ab Tightness (20%).
- **Biceps (`biceps`):** Apparent Peak/Size (35%, paired with L/R tape), Vascularity/Veins (25%), Muscle Separation (40%).
- **Full Body (`full_body`):** Overall Leanness (35%), V-Taper/Proportions (25%), Muscularity/Tone (25%), Posture & Symmetry (15%).
- **Face (`face`):** Facial Chubbiness (25%, inverted), Jawline Definition (30%), Puffiness/Water (15%, inverted), **Energy / Alertness** (20%: `0–3` Drowsy · `4–6.5` Active · `7–10` Energetic), Overall Refreshed Look (10%).

### C. Required Photo Metadata Contract (MLOps-Ready)
Every photo entry carries clean, versioned metadata so future **Ollama Vision** and **MediaPipe** pipelines never mix apples with oranges:
- `zone`: `"abs" | "biceps" | "full_body" | "face"`
- `albumType`: `"official" | "motivation_pump"` *(default trend charts include `"official"` only)*
- `context`: `"morning_fasted" | "post_workout_pump" | "other"`
- `cameraType`: `"rear_distance" | "front_close" | "imported"` *(flags arm's-length facial distortion)*
- `lighting`: `"diffuse_natural" | "room_consistent" | "overhead_harsh" | "other"`
- `tags`: `string[]` (e.g., `["high_sodium", "low_sleep", "hydrated", "walked"]`)
- `scores`: `Record<string, number>` (manual ground truth, **nullable** in Photo-Only Mode)
- `aiSuggestion` *(P1.4b)*: `{ model, scores, confidence, createdAt }` — strictly separate from human scores.

---

## 4. Lazy-Beginner & Anti-Anxiety Feature Spec (Phase 1.5)

1. **Non-Zero Day Logger:** 1-tap daily buttons — *Walked (5/10/20 min)*, *Micro-Workout (2–5 min)*, *Drank Water*, *Protein Meal*, *Stretched / Desk Break*, or *Planned Rest Day*. All keep momentum gently without guilt.
2. **2 / 5 / 10-Minute No-Equipment Micro-Menu:** Beginner-friendly zero-gym actions tailored to heavy starting weights (`100 kg+`, joint-friendly: seated/wall pushups, marching in place, post-meal 10-min walk, neck/shoulder mobility).
3. **Adherence-Neutral Habit View:** Optional gentle weekly dot grid (no broken-streak fire icon turning red; **free rest/freeze days** and **streak opt-out** toggle).
4. **Healthy Photo Cadence Setting:** Default check-in reminder label: **every 2–4 weeks** (body) or **weekly** (face/debloat). Never scolds missed photos.
5. **Quick Context Chips for Puffiness/Bloat:** Explains overnight scale/face jumps (*"High sodium + low sleep often causes 1–2 kg temporary water retention — trust your 7-day EMA"*).
6. **Dysmorphia-Safe Preferences:** Independently toggle `Blur photos by default`, `Photo-Only Mode (hide 0–10 scores)`, `Hide BMI / weight numbers`, and `Discreet mode`.
7. **Realistic Beginner Guidance (South Asian Context):** Calm info cards highlighting walking consistency, realistic protein (`1.2–1.5 g/kg`), hydration/fiber, and why spot-reduction is a myth.

---

## 5. Privacy, PWA & Android Readiness

- **Today (built):** IndexedDB for photos, namespaced `localStorage` for metrics and profiles (`Arjun`, `Priya`, `Karthik` pre-seeded + custom profiles). The JSON export does **not** include photos yet.
- **Target (P1.3–P1.4):** localhost FastAPI + SQLite, photos as files on disk, accounts with hashed passwords, export with images, hard delete. No cloud, no remote deploy, no offline sync in v1.
- **PWA:** `manifest.json`, `icon.svg`, `sw.js`, React `ErrorBoundary`. Offline use does not work yet because `sw.js` does not cache the app bundles.
- **Android Path:**
  - **Primary (Capacitor):** `capacitor.config.ts` wraps `dist/` into `.apk` / `.aab` (native Camera for live Ghost Overlay, biometric vault lock, gentle local reminders, isolated storage).
  - **Alternative (React Native / Expo):** Shared pure `packages/metrics` core if 100% native UI is built later.
- **Future AI Vision (Local Ollama):** Decoupled FastAPI service (`apps/ml`) calling local Ollama Vision models (`moondream` → `llama3.2-vision` → larger local VLMs). Explicit opt-in only; zero third-party cloud uploads.

---

## 6. Known Gaps (2026-12-23 review)
- Backup drops photos; import overwrites without validation or confirmation.
- No authentication; the `pin` field is unused.
- "7-day EMA" counts entries, not days.
- Default date uses UTC (wrong before 05:30 IST).
- Untouched rubric sliders save as 5, which would pollute ML ground truth.
- Recomposition compares only the first and latest entries.
- The AI prompt does not name the rubric keys (except `energy`).
- No edit for entries, no delete confirmation, several unlinked form labels.

---

## 7. Explicit Non-Goals (For Now)
- Full regional calorie/food database (link/companion mindset instead of competing with MacroFactor/MyFitnessPal).
- Complex rep-by-rep gym logging (Micro-Menu covers beginners; free-text notes cover lifters).
- Medical diagnosis or MRI-equivalent visceral fat claims.
- Public social feeds, leaderboards, ads, or guilt-tripping push notifications.
