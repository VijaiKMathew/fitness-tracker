# PhysiqueLog — Local-First Fitness & 4-Zone Progress Tracker

A privacy-first fitness tracker built with **React + TypeScript + Vite**. Today it runs **100% locally in your browser** (IndexedDB + localStorage) with 3 pre-seeded demo profiles (`Arjun`, `Priya`, `Karthik`), South Asian BMI/waist cutoffs, 4-zone photo tracking (**Abs**, **Biceps**, **Full Body**, **Face** with **Drowsy / Active / Energetic** alertness), and a decoupled FastAPI + **local Ollama Vision** ML scaffold (`apps/ml`). The JSON backup includes your body photos, so keep the file private.

## Quick Links (Easy Review)
- **App Guide (HTML):** [Open rendered in browser](https://htmlpreview.github.io/?https://github.com/VijaiKMathew/fitness-tracker/blob/main/docs/guides/2026-12-23_app-guide.html) · [Source file](docs/guides/2026-12-23_app-guide.html)
- **Full Docs Index:** [docs/README.md](docs/README.md)
- **Design System & IA:** [DESIGN.md](DESIGN.md)

| Category | Key Documents |
|---|---|
| **Research** | [Deep Photo-Tracking & Lazy-UX Research](docs/research/2026-12-23_deep-research-photo-tracking-and-lazy-ux.md) · [Competitor Comparison](docs/research/2026-12-23_competitor-comparison.md) · [Initial Reddit/X Notes](docs/research/2026-12-23_reddit-twitter-research.md) |
| **Product** | [Product Spec (v0.4.1)](docs/product/2026-12-23_research-and-product-spec.md) · [Feature Matrix](docs/product/2026-12-23_feature-analysis-matrix.md) · [4-Zone Rubric](docs/product/2026-12-23_four-zone-metric-rubric.md) |
| **Engineering** | [Architecture & Production Plan](docs/engineering/2026-12-23_architecture-and-production-plan.md) · [MLOps & DevOps Blueprint](docs/engineering/2026-12-23_mlops-devops-blueprint.md) · [MAANG Roadmap](docs/engineering/2026-12-23_maang-roadmap-and-timeline.md) |
| **QA & Screenshots** | [Playwright E2E Report](reports/qa/2026-12-23_playwright-e2e-report.md) · [DevTools Console Report](reports/qa/2026-12-23_browser-devtools-console-report.md) · [Visual Regression Report](reports/qa/2026-12-23_visual-regression-screenshots-report.md) · [Screenshots](reports/qa/screenshots/) |

## Features (Phase 1 MVP)
- **Multi-User Login Screen:** 3 pre-seeded demo users with synthetic logs & visuals + create new local user.
- **Dashboard:** Latest weight, 7-day EMA trend, South Asian/Global BMI, Waist-to-Height Ratio (visceral-fat proxy), U.S. Navy Body Fat %, Recomposition Detector, and 4-zone summary cards.
- **Body Log:** Fast metric (`kg`, `cm`) entry for weight, waist, neck, hip, chest, and bicep (L/R) with notes.
- **4-Zone Photo Vault & Guided Scoring:** Upload photos for **Abs**, **Biceps**, **Full Body**, and **Face** (including **Drowsy / Active / Energetic** alertness), tag context (`morning_fasted`, `post_workout_pump`, `other`), and compute the 0–100 composite index.
- **Before / After Slider:** Interactive draggable comparison slider between any two check-ins in the same zone, with context-mismatch warnings and metric deltas.
- **Historical Trends:** Interactive line charts for weight (raw + 7-day EMA) and each zone's composite score.
- **Privacy Mode:** Blur photos by default toggle + JSON export/import backup.

## Local Development
```bash
npm install
npm run dev
```

## Verification & Production Build
```bash
npm run typecheck
npm test
npm run build
npx playwright test
```

## Docker (Production Parity)
```bash
docker build -t fitness-tracker .
docker run -p 8080:80 fitness-tracker
```
