# PhysiqueLog — Support Team Handover & Operations Runbook

**Date:** 2026-12-23  
**Audience:** Support Engineers, QA, and Developers taking over day-to-day operation of **PhysiqueLog**.

---

## 1. Quick Overview
- **What the app does:** Local-first fitness & 4-zone photo progress tracker (**Abs**, **Biceps**, **Full Body**, **Face** with **Drowsy / Active / Energetic** alertness). Tailored with South Asian / Indian BMI (`≥ 23` overweight, `≥ 25` obese) and waist cutoffs (`≥ 90 cm` male / `≥ 80 cm` female).
- **Two operating modes:**
  1. **Demo / Browser mode:** Data stays in `localStorage` + `IndexedDB` (3 seeded demo profiles: `Arjun`, `Priya`, `Karthik`).
  2. **Account / Server mode:** Data and photo files are saved by `apps/api` (FastAPI + SQLite) inside the local `data/` directory.
- **Important policy:** Per `AGENTS.md`, use **native localhost processes** for day-to-day dev/testing and **Podman** only for container/productionization checks. No remote deployment is active yet.

---

## 2. Starting & Stopping the App (Localhost)

Run each service in its own terminal from the project root:

```bash
# 1. Frontend (http://127.0.0.1:5173)
npm install
npm run dev

# 2. Backend API (http://127.0.0.1:8000) — needed for Account mode
npm run api

# 3. Optional Local Vision AI Service (http://127.0.0.1:8001)
ollama pull qwen2.5vl:3b   # one-time download (~3.2 GB)
OLLAMA_MODEL=qwen2.5vl:3b npm run ml
```

**Health checks:**
```bash
curl http://127.0.0.1:5173/              # expects HTTP 200
curl http://127.0.0.1:8000/api/health    # expects {"status":"ok"}
curl http://127.0.0.1:8001/health        # expects {"status":"ok","model":"qwen2.5vl:3b",...}
```

**Container verification (production parity only — Podman):**
```bash
podman build -t fitness-tracker .
podman run --rm -p 8080:80 localhost/fitness-tracker:latest
```

---

## 3. Verification Suite (Run Before Releases)

```bash
npm run typecheck     # TypeScript strict check
npm run lint          # ESLint (0 errors expected; react-hooks warnings are non-blocking)
npm test              # 28 Vitest unit tests
npm run test:api      # 8 FastAPI pytest tests
npm run test:ml       # 11 ML service pytest tests
npm run build         # Production Vite bundle -> dist/
npm run test:e2e      # 12 Playwright Chrome E2E tests
```

---

## 4. Common Support Issues & Fixes

| Symptom | Root Cause | Fix |
|---|---|---|
| **"The local server is not reachable"** | `apps/api` is not running | Start `npm run api` and verify `http://127.0.0.1:8000/api/health` |
| **Browser data missing after switching URL** | `localhost:5173` and `127.0.0.1:5173` have separate `localStorage`/`IndexedDB` | Always use the same exact URL (`http://127.0.0.1:5173/`) |
| **"The local AI is not available right now."** | `apps/ml` or Ollama is stopped | Start Ollama and run `OLLAMA_MODEL=qwen2.5vl:3b npm run ml` |
| **AI returned 0.6–0.9 instead of 0–10** | Using small `moondream` model | Switch to `OLLAMA_MODEL=qwen2.5vl:3b` (`rubric-v2` prompt verified on 0–10 scale) |
| **Camera denied on Capture** | Browser blocked camera permission or non-HTTPS origin | Allow camera permission in browser settings, or use the built-in file upload fallback |
| **Stale UI after an update** | Old cached service worker assets | Hard-refresh (`Cmd+Shift+R`) or unregister SW in Chrome DevTools → Application → Service Workers |
| **Cross-origin request refused (`403`)** | Mutating request `Origin` header doesn't match `Host` | Access via the matching host/proxy configured in Vite / Nginx |
| **Export/Import backup rejected** | Backup file exceeds 200 MB or invalid schema | Confirm file is a valid PhysiqueLog JSON export under 200 MB |

---

## 5. Account, Password & Data Operations
- **Change password:** Signed-in users use **Settings → Change password** (`POST /api/auth/change-password`). Requires current password + new password (min 8 chars).
- **Delete account:** **Settings → Delete account** (`DELETE /api/account`, password required) permanently removes the user, entries, and photo files.
- **Backup & restore:** **Settings → Export JSON** / **Import a backup file** (includes body entries, photo metadata, images, and habits). Treat exported JSON files as sensitive — they contain body photos.
- **Importing browser data into an account:** Use **Settings → Copy data from this browser**. It merges safely without duplicating existing entries; only delete the browser copy after confirming the import summary shows zero skipped items.

---

## 6. Escalation & Related Docs
- **Tech Stack & Architecture:** [2026-12-23_tech-stack-and-architecture.md](../engineering/2026-12-23_tech-stack-and-architecture.md)
- **Product Spec:** [2026-12-23_research-and-product-spec.md](../product/2026-12-23_research-and-product-spec.md)
- **Hosting Comparison (if deploying later):** [2026-12-23_hosting-comparison-firebase-vercel-cloudflare.md](../engineering/2026-12-23_hosting-comparison-firebase-vercel-cloudflare.md)
- **Stitch & Chrome DevTools MCP Guide:** [2026-12-23_stitch-and-devtools-mcp-guide.md](../engineering/2026-12-23_stitch-and-devtools-mcp-guide.md)
- **MLOps & Vision Baseline:** [2026-12-23_mlops-devops-blueprint.md](../engineering/2026-12-23_mlops-devops-blueprint.md)
- **QA Reports:** [reports/qa/](../../reports/qa/)
