# Initial Setup Guide — Localhost & Podman (Recreate Everything)

**Date:** 2026-12-23  
**Goal:** Step-by-step instructions so anyone cloning this repo can run **PhysiqueLog**, load the synthetic demo profiles (`Arjun`, `Priya`, `Karthik`), run all tests, optionally enable local **Ollama Vision (`qwen2.5vl:3b`)**, and verify the production container with **Podman**.

---

## 1. Prerequisites

| Tool | Required? | Purpose |
|---|---|---|
| **Git** | Yes | Clone the repository |
| **Node.js 22+ & npm** | Yes | Frontend (`React + Vite`), unit & E2E tests |
| **`uv`** | Yes (for API/ML) | Isolated Python 3.12 environments for `apps/api` and `apps/ml` |
| **Google Chrome** | Yes (for E2E) | Playwright browser tests |
| **Ollama** | Optional | Local AI vision scoring (`qwen2.5vl:3b`, ~3.2 GB) |
| **Podman** | Optional (Prod check) | Production-parity Nginx container verification |

---

## 2. Clone & Quick Setup

```bash
git clone https://github.com/VijaiKMathew/fitness-tracker.git
cd fitness-tracker
chmod +x scripts/setup-local.sh
./scripts/setup-local.sh
```

Or manually:
```bash
npm install
```

---

## 3. Run on Localhost (Day-to-Day Dev & Testing)

Open up to 3 terminals from the repo root:

```bash
# Terminal 1 — Web Frontend (required) -> http://127.0.0.1:5173
npm run dev

# Terminal 2 — Backend API (FastAPI + SQLite, optional for Account mode) -> http://127.0.0.1:8000
npm run api

# Terminal 3 — Local Vision AI (optional) -> http://127.0.0.1:8001
ollama pull qwen2.5vl:3b        # one-time download (~3.2 GB)
OLLAMA_MODEL=qwen2.5vl:3b npm run ml
```

### Quick Health Checks
```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5173/   # expects 200
curl -s http://127.0.0.1:8000/api/health                          # expects {"status":"ok"}
curl -s http://127.0.0.1:8001/health                              # expects {"status":"ok","model":"qwen2.5vl:3b",...}
```

### Viewing the Demo Data
1. Open **http://127.0.0.1:5173/** in Google Chrome.
2. Scroll to **"Or try it in this browser only"** and click **Arjun (Demo — Male, 32)** or **Karthik (Demo — Male, 26)**.
3. Open **Vault** or **Compare** and click **`Photos Blurred`** in the top bar to reveal the 10-month synthetic progression images.
   *(If you visited an older version before, run `localStorage.removeItem("physiquelog_seeded_v1"); location.reload();` in DevTools Console once.)*

---

## 4. Run All Automated Checks

```bash
npm run typecheck     # TypeScript strict check
npm run lint          # ESLint (0 errors expected)
npm test              # 28 Vitest unit tests
npm run test:api      # 8 FastAPI pytest tests
npm run test:ml       # 11 ML service pytest tests
npm run build         # Production Vite bundle -> dist/
npm run test:e2e      # 12 Playwright Chrome E2E tests
```

---

## 5. Run with Podman (Production Parity Only)

Per `AGENTS.md`, use **Podman** for container/production verification only (use native localhost above for regular dev/testing).

```bash
# macOS one-time VM setup (skip if already running)
podman machine start

# Build the multi-stage Nginx image
podman build -t fitness-tracker .

# Run locally on port 8080
podman run --rm -p 8080:80 localhost/fitness-tracker:latest
```

Then open **http://127.0.0.1:8080/** in your browser. Press `Ctrl+C` to stop the container.
