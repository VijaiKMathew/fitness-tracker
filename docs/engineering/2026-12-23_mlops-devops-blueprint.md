# MLOps, DevOps & Multi-App Scalability Blueprint

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Goal:** Production-grade engineering habits you can reuse across multiple web/ML apps.

---

> **Note (2026-12-23):** the backend plan and the AI evaluation metrics now live in the [architecture plan](2026-12-23_architecture-and-production-plan.md).

## 1. Repository & Multi-App Scaling Path

Start simple in Phase 1, evolve to a monorepo in Phase 3:

```text
fitness-tracker/
├── .github/workflows/ci.yml    # Lint, typecheck, test, build
├── docs/                       # Timestamped specs, ADRs, research
├── src/
│   ├── core/                   # Pure domain logic (metrics, formulas, types)
│   ├── storage/                # Storage interface, planned in P1.2
│   ├── components/             # Reusable UI components
│   └── pages/                  # Dashboard, Body Log, Photo Vault, Compare
├── Dockerfile                  # Multi-stage Nginx production image
├── DESIGN.md                   # Design tokens & visual guidelines
└── package.json
```

When adding a second app (e.g., mobile app or admin/analytics app), promote `src/core` → `packages/metrics`, `src/components` → `packages/ui`, and place web/api/ml under `apps/`.

---

## 2. GitHub CI/CD Pipeline (`.github/workflows/ci.yml`)

Every push / PR runs:
1. **Install** (`npm ci` with lockfile caching)
2. **Typecheck** (`npx tsc --noEmit`)
3. **Unit Tests** (`npx vitest run` — covers EMA, BMI, WHtR, Navy BF%, 4-zone indices)
4. **Build** (`npx vite build` — verifies bundle compiles cleanly)
5. **Security Audit** (optional non-blocking `npm audit --audit-level=high`)
6. **Deploy** (on `main` merge → Vercel / Cloudflare Pages / container registry)

---

## 3. MLOps Track for Image Analysis (Phase 4)

1. **Dataset Versioning:** Export your Phase 1 check-ins as a versioned JSON + local image manifest (`dataset_v1`).
2. **Pre-processing Service (FastAPI):**
   - Image quality check (blur, exposure, framing).
   - Landmark extraction (MediaPipe Pose / FaceMesh) for auto-alignment.
3. **Model Evaluation Harness:**
   - Metric: **Mean Absolute Error (MAE)** and **Spearman rank correlation** vs. your manual 0–10 scores.
   - Track every prompt/model change with experiment metadata (model version, latency, cost per image).
4. **Human-in-the-Loop UX:** Always display AI scores as *suggestions* alongside your editable score and confidence range.

### Baseline Smoke Test (2026-12-23)
- **Model:** `moondream:latest` (1.7 GB, local Ollama, `prompt_version: "rubric-v1"`).
- **Latency:** `5.85 s` locally on Apple Silicon (synthetic screenshot `05-compare-face-desktop.png`, `zone: "face"`).
- **Result:** Valid JSON with all 5 `face` keys (`chubbiness: 0.6`, `jawline: 0.7`, `puffiness: 0.8`, `energy: 0.8`, `refreshed: 0.9`).
- **Finding:** Emitted `0–1`-range floats instead of `0–10` scores.

### `qwen2.5vl:3b` Synthetic Benchmark (2026-12-23)
- **Model:** `qwen2.5vl:3b` (3.2 GB, local Ollama, `prompt_version: "rubric-v2"`).
- **Dataset:** 8 images from `public/synthetic/` (Month 1 vs Month 10 for **Arjun** & **Karthik**, `face` & `biceps`).
- **Success rate:** `8/8` valid exact-key `0–10` JSON responses; average latency **~8.4 s/image**; overall **MAE: 1.94**.
- **Per-image MAE:** Arjun face M1 `3.80` / M10 **`1.40`**, Arjun biceps M1 `3.50` / M10 **`1.07`**, Karthik face M1 **`0.80`** / M10 `1.98`, Karthik biceps M1 `2.00` / M10 **`0.97`**.
- **Finding:** Directional progression is captured (`jawline`, `energy`, `size`, `vascularity` rise from M1 to M10), with central-tendency anchoring around `5.0`/`3.0` on single-image baseline shots — reinforcing human-in-the-loop suggestions rather than auto-saving.
