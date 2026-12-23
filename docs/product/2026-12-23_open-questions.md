# Open Questions & Decisions Log

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Action:** Reply with your preferences (e.g., `1A, 2A, 3A`) or say **"use recommended defaults"** so we can lock in Phase 1 and start building.

---

### Q1. Photo Storage & Privacy (MVP)
- **A (Recommended):** 100% local in browser (**IndexedDB** for photos + JSON export/import backup). Zero cloud cost, maximum privacy.
- **B:** Connect cloud storage right away (Supabase Storage / Cloudflare R2).

**Resolution (2026-12-23, supersedes A):** localhost FastAPI + SQLite backend with photos as files on disk. No cloud storage. See `AGENTS.md`.

### Q2. Image Analysis Starting Point
- **A (Recommended):** Guided **manual 0–10 scoring** + **before/after slider** + **trends** first, then add a decoupled FastAPI Vision/VLM service in Phase 4.
- **B:** Integrate an LLM Vision API key directly in Phase 1/2.

### Q3. Default Units
- **A (Recommended):** Metric (`kg`, `cm`) default with an Imperial (`lb`, `in`) toggle.
- **B:** Imperial default.

### Q4. Frontend Stack & Design System
- **A (Recommended):** **React + TypeScript + Vite** + Tailwind CSS (or clean CSS variables) following a warm minimalist editorial `DESIGN.md` (320px responsive, dark/light ready, keyboard accessible).
- **B:** Next.js (App Router) if you specifically want SSR/API routes in the same project.

### Q5. Deployment & GitHub Target
- **A (Recommended):** Initialize Git repo locally + **GitHub Actions CI/CD** + **Dockerfile** + ready for **Vercel / Cloudflare Pages** free tier.
- **B:** Self-hosted Docker Compose only.

### Q6. Biological Sex / Navy BF% Formula Parameter
- The U.S. Navy Body Fat % formula uses slightly different equations for male (neck, waist, height) vs. female (neck, waist, hip, height). Should the profile include an optional selector so both formulas work cleanly? (**Recommended: Yes**).
