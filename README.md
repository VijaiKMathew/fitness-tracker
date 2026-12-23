# PhysiqueLog — Local-First Fitness & 4-Zone Progress Tracker

A privacy-first fitness tracker built with **React + TypeScript + Vite**, a localhost **FastAPI + SQLite** backend (`apps/api`), and a decoupled **FastAPI + Ollama Vision** service (`apps/ml`). Includes **10 months of synthetic progression data** (40 optimized JPEGs in `public/synthetic/`) for **Arjun** (`100 → 73 kg` cut) and **Karthik** (`66 → 84 kg` bulk).

## Quick Links
- **App Guide (HTML):** [Open rendered](https://htmlpreview.github.io/?https://github.com/VijaiKMathew/fitness-tracker/blob/main/docs/guides/2026-12-23_app-guide.html) · [Source](docs/guides/2026-12-23_app-guide.html)
- **Full Docs Index:** [docs/README.md](docs/README.md)
- **Design System:** [DESIGN.md](DESIGN.md) · **Google Stitch Project:** https://stitch.withgoogle.com/projects/8175235810434484956

| Category | Key Documents |
|---|---|
| **Engineering** | [Tech Stack & Architecture](docs/engineering/2026-12-23_tech-stack-and-architecture.md) · [Architecture Plan](docs/engineering/2026-12-23_architecture-and-production-plan.md) · [MLOps Blueprint](docs/engineering/2026-12-23_mlops-devops-blueprint.md) · [Hosting Comparison](docs/engineering/2026-12-23_hosting-comparison-firebase-vercel-cloudflare.md) · [Stitch & DevTools MCP Guide](docs/engineering/2026-12-23_stitch-and-devtools-mcp-guide.md) |
| **Support** | [Support Handover & Operations Runbook](docs/support/2026-12-23_support-handover-runbook.md) |
| **Product** | [Product Spec](docs/product/2026-12-23_research-and-product-spec.md) · [Feature Matrix](docs/product/2026-12-23_feature-analysis-matrix.md) · [4-Zone Rubric](docs/product/2026-12-23_four-zone-metric-rubric.md) |
| **Research** | [Deep Photo-Tracking & Lazy-UX Research](docs/research/2026-12-23_deep-research-photo-tracking-and-lazy-ux.md) · [Competitor Comparison](docs/research/2026-12-23_competitor-comparison.md) |
| **QA Reports** | [Playwright E2E](reports/qa/2026-12-23_playwright-e2e-report.md) · [DevTools Console](reports/qa/2026-12-23_browser-devtools-console-report.md) · [Visual Regression](reports/qa/2026-12-23_visual-regression-screenshots-report.md) |

## Run Locally
```bash
npm install
npm run dev                                  # Frontend: http://127.0.0.1:5173
npm run api                                  # Backend API: http://127.0.0.1:8000
OLLAMA_MODEL=qwen2.5vl:3b npm run ml         # Local Vision AI: http://127.0.0.1:8001
```

## Verification Suite
```bash
npm run typecheck && npm run lint && npm test && npm run test:api && npm run test:ml && npm run build && npm run test:e2e
```

## Container Check (Production Parity Only — Podman)
```bash
podman build -t fitness-tracker .
podman run --rm -p 8080:80 localhost/fitness-tracker:latest
```
