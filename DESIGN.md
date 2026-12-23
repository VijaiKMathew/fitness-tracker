# DESIGN.md — PhysiqueLog

## Aesthetic Direction
**Warm Editorial Minimalism** — crisp, calm, data-first interface inspired by modern athletic journals (*Happy Scale* calm + *MacroFactor* neutrality + *Gentler Streak* warmth). High legibility, zero clutter, flat cards with subtle hairline borders, no heavy gradients, neon rings, or drop shadows.

## Color Tokens
- `--bg`: `#F7F6F2` (warm off-white canvas)
- `--surface`: `#FFFFFF` (cards, drawers)
- `--surface-muted`: `#EFECE6` (pills, secondary wells)
- `--text`: `#1A1A18` (primary ink)
- `--text-muted`: `#5F5D57` (labels, captions — WCAG AA compliant)
- `--border`: `#E2DFD7` (hairline dividers)
- `--accent`: `#1F5F4A` (deep forest green — progress, primary actions)
- `--accent-soft`: `#E6F0EC` (active nav, subtle highlights)
- `--warn`: `#B45309` (amber — context mismatch, lens/bloating info)
- `--danger`: `#B91C1C` (muted crimson — destructive actions only, never scolding)

## Typography
- Primary UI: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- Numeric data / metrics: `font-variant-numeric: tabular-nums;` for aligned tables and KPI readouts.

## Information Architecture (6 Calm Sections)
Navigation uses a bottom tab bar on mobile (thumb-friendly) and clean horizontal pills on desktop:
1. **Today (Home)** — *Single-focus daily launchpad.* Shows 1 Non-Zero Day win, current Mini-Milestone progress bar (e.g., `100 → 96 kg`), latest 7-day EMA weight, and 1 calm action CTA. Progressive disclosure hides raw complexity until requested.
2. **Capture** — *Guided Photo Studio.* Zone selector (`Abs`, `Biceps`, `Full Body`, `Face`), **Official vs. Pump/Motivation** toggle, **Ghost Overlay** with opacity slider, grid/level guide, 3s/5s/10s self-timer, distance/lighting mini-checklist, and quick upload/bulk-import.
3. **Compare** — *Visual Proof Studio.* Modes: **Wipe Slider**, **Side-by-Side** (with date/weight/waist badges), **Cross-Dissolve Fade**, and **Timelapse Preview/Export**. Flags context or lens mismatches gently in amber.
4. **Vault** — *Private Multi-Album Gallery.* Filter by zone (`Abs`, `Biceps`, `Full Body`, `Face`) and album (`Official Baseline` vs `Pump / Motivation`), blur-by-default toggle, optional photo-only mode (hide scores).
5. **Log** — *Frictionless Entry.* Fast 10-second weight + waist/neck/bicep tape log, plus 1-tap context chips (`Morning Fasted`, `High Sodium`, `Low Sleep`, `Walked`, `Bloated`, `Rest Day`).
6. **Trends & Milestones** — *Long-Term Signal.* 7-day EMA weight chart, 4-zone composite trend lines, Mini-Milestone roadmap with optional non-food rewards, Recomposition Detector banner, and cross-metric correlation notes.

*(Profile, South Asian/Global cutoffs, JSON Backup/Restore, Dysmorphia-Safe Preferences, and Local Ollama Vision settings live cleanly inside a **Settings** drawer accessible from the header.)*

## Core Interaction & Psychology Principles
1. **Adherence-Neutral Copy:** Never shame, guilt, or show red "FAILED" banners. Missed days are neutral; rest days are valid.
2. **One Primary Action per Screen:** Beginners and low-motivation users must immediately spot the next 10-second step without scanning 12 widgets.
3. **Progressive Disclosure:** Surface *meaning* first (trend arrow, mini-milestone %, plain-language insight), keep formulas and sub-rubrics one click deeper.
4. **Lazy-Friendly Friction Budget:** Daily Non-Zero check-in takes **≤ 2 taps**; body weight log takes **≤ 10 seconds**; photo check-in prompts **every 2–4 weeks** (default) with zero daily nag.
5. **Opt-Out Everything Stressful:** Streaks (off by default or with free freeze days), numeric scoring (optional Photo-Only Mode), BMI/weight visibility (toggleable), and AI suggestions (manual review required).

## Layout & Accessibility
- Responsive down to `320px` viewport; thumb-zone bottom nav on mobile.
- Minimum `44px` tap targets on all primary buttons, chips, and sliders.
- Full keyboard navigation (`:focus-visible` outline in `--accent`).
- Privacy blur toggle (`blur(20px)`) on all body photos by default; optional PIN lock in Phase 2/3.
- Clear, encouraging empty states and explicit disabled button states.
