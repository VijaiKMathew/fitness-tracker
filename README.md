# PhysiqueLog — Local-First Fitness & 4-Zone Progress Tracker

A production-ready, privacy-first fitness tracker built with **React + TypeScript + Vite**. All data and body photos stay **100% local in your browser** (IndexedDB + localStorage) during the MVP phase, with clean adapter boundaries ready for a future FastAPI + **local Ollama Vision** service.

## Features (Phase 1 MVP)
- **Dashboard:** Latest weight, 7-day EMA trend, BMI, Waist-to-Height Ratio (visceral-fat proxy), U.S. Navy Body Fat %, and 4-zone summary cards.
- **Body Log:** Fast metric (`kg`, `cm`) entry for weight, waist, neck, hip, chest, and bicep (L/R) with notes.
- **4-Zone Photo Vault & Guided Scoring:** Upload photos for **Abs**, **Biceps**, **Full Body**, and **Face**, tag context (`morning_fasted`, `post_workout_pump`, `other`), score 0–10 rubrics, and compute the 0–100 composite index.
- **Before / After Slider:** Interactive draggable comparison slider between any two check-ins in the same zone, with automatic metric deltas.
- **Historical Trends:** Interactive line charts for weight (raw + 7-day EMA) and each zone's composite score.
- **Privacy Mode:** Blur photos by default toggle + one-click JSON export/import backup.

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
```

## Docker (Production Parity)
```bash
docker build -t fitness-tracker .
docker run -p 8080:80 fitness-tracker
```

## Documentation
See [`docs/`](docs/) for research findings, feature prioritization, 4-zone metric rubrics, MLOps/DevOps blueprint, and open decisions.
