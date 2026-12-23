# PhysiqueLog — Local-First Fitness & 4-Zone Progress Tracker

A private fitness tracker with a **React + TypeScript** frontend and a **localhost FastAPI + SQLite** backend: accounts, four-zone photo tracking (Abs, Biceps, Full Body, Face), body log, camera with ghost overlay, timelapse, and optional local Ollama score suggestions. A browser-only demo mode needs no server. Backup files include your body photos, so keep them private. Status: [phased plan](docs/engineering/2026-12-23_architecture-and-production-plan.md).

## Quick Links (Easy Review)
- **App Guide (HTML):** [Open rendered in browser](https://htmlpreview.github.io/?https://github.com/VijaiKMathew/fitness-tracker/blob/main/docs/guides/2026-12-23_app-guide.html) · [Source file](docs/guides/2026-12-23_app-guide.html)
- **Full Docs Index:** [docs/README.md](docs/README.md)
- **Design System & IA:** [DESIGN.md](DESIGN.md)

| Category | Key Documents |
|---|---|
| **Research** | [Deep Photo-Tracking & Lazy-UX Research](docs/research/2026-12-23_deep-research-photo-tracking-and-lazy-ux.md) · [Competitor Comparison](docs/research/2026-12-23_competitor-comparison.md) · [Initial Reddit/X Notes](docs/research/2026-12-23_reddit-twitter-research.md) |
| **Product** | [Product Spec (v1.0.0)](docs/product/2026-12-23_research-and-product-spec.md) · [Feature Matrix](docs/product/2026-12-23_feature-analysis-matrix.md) · [4-Zone Rubric](docs/product/2026-12-23_four-zone-metric-rubric.md) |
| **Engineering** | [Architecture & Production Plan](docs/engineering/2026-12-23_architecture-and-production-plan.md) · [MLOps & DevOps Blueprint](docs/engineering/2026-12-23_mlops-devops-blueprint.md) · [MAANG Roadmap](docs/engineering/2026-12-23_maang-roadmap-and-timeline.md) |
| **QA & Screenshots** | [Playwright E2E Report](reports/qa/2026-12-23_playwright-e2e-report.md) · [DevTools Console Report](reports/qa/2026-12-23_browser-devtools-console-report.md) · [Visual Regression Report](reports/qa/2026-12-23_visual-regression-screenshots-report.md) · [Screenshots](reports/qa/screenshots/) |

## Features
- **Today:** tiny daily check-ins, mini-milestones, calm trend, one next action.
- **Capture:** camera with ghost overlay and self-timer, upload, bulk import.
- **Compare:** wipe, side-by-side, fade, timelapse.
- **Vault, Log, Trends:** filtered private gallery, editable body entries, health proxies and zone charts.
- **Accounts and data:** sign-in, import from the browser, JSON backup, account deletion, photo-only and hide-weight modes.

## Run locally
Needs Node 22+ and [uv](https://docs.astral.sh/uv/).

```bash
npm install
npm run api   # terminal 1
npm run dev   # terminal 2
npm run ml    # optional: AI suggestions, needs Ollama with a vision model
```

## Verify
```bash
npm run typecheck && npm test && npm run test:api && npm run test:ml
npm run build && npm run test:e2e
```

## Docker
```bash
docker compose up --build   # http://127.0.0.1:8080
```
The compose stack has not been built or run yet.
