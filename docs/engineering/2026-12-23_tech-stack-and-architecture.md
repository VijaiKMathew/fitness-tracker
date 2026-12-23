# PhysiqueLog — Tech Stack & System Architecture

**Date:** 2026-12-23  
**Version:** 1.0.0  
**Scope:** Exact verified stack, architecture, data flow, and security boundaries used in the repository.

---

## 1. Tech Stack Summary

| Layer | Technology | Version / Notes | Purpose |
|---|---|---|---|
| **Frontend UI** | React + TypeScript | React `^18.3.1`, TS `^5.7.3` (strict) | 6-section calm web app (`Today`, `Capture`, `Compare`, `Vault`, `Log`, `Trends`) + `Settings` drawer |
| **Build & Dev Server** | Vite | `^6.0.7` | Fast HMR dev server (`127.0.0.1:5173`), code-split production bundle (`Trends` lazy-loaded) |
| **Charts & Icons** | Recharts + Lucide React | Recharts `^2.15.0`, Lucide `^0.469.0` | Weight/EMA & 4-zone trend charts; minimalist icons |
| **Styling & Design** | Plain CSS + CSS Variables | [DESIGN.md](../../DESIGN.md) | Warm Editorial Minimalism (`#F7F6F2`, `#FFFFFF`, `#E2DFD7`, `#1F5F4A`, `tabular-nums`, `44px` tap targets) |
| **PWA / Offline** | Web Manifest + Service Worker | `public/manifest.json`, `public/sw.js` | Installable on mobile Chrome; network-first HTML, cache-first static assets |
| **Android Packaging** | Capacitor (config ready) | `capacitor.config.ts` | Future `.apk` / `.aab` wrapper around `dist/` (not yet compiled natively) |
| **Backend API (`apps/api`)** | FastAPI + Uvicorn + Pydantic | `fastapi>=0.115`, `uvicorn>=0.32`, `pydantic>=2.9`, `python-multipart>=0.0.12`, `pillow>=11` | Localhost-only multi-user accounts, auth sessions, body logs, photo files on disk, backups, AI proxy (`127.0.0.1:8000`) |
| **Database** | SQLite (via `apps/api/app/db.py`) | Built-in Python `sqlite3` | Stores users, hashed passwords, sessions, profiles, preferences, body entries, photo metadata, habits |
| **Browser Demo Storage** | IndexedDB + `localStorage` | `src/storage/local.ts` | Used in Demo / Browser mode before signing into a server account (`Arjun`, `Priya`, `Karthik` seeds) |
| **Local Vision ML (`apps/ml`)** | FastAPI + Ollama Vision | `moondream:latest` (1.7 GB) & `qwen2.5vl:3b` (3.2 GB) | Decoupled score-suggestion service (`127.0.0.1:8001`) calling local Ollama (`127.0.0.1:11434`); **never** called directly by the browser |
| **Shared Rubric Contract** | JSON Schema | `shared/rubric.json` | Single source of truth for 4-zone keys, weights, inversion flags, and anchors across Web, API, and ML |
| **Python Tooling** | `uv` | Python `3.12` | Fast isolated env execution for `apps/api` and `apps/ml` |
| **Unit Testing** | Vitest + pytest | Vitest `^2.1.8`, `pytest` | `28` frontend tests, `8` API tests, `11` ML tests |
| **E2E Browser Testing** | Playwright | `@playwright/test ^1.66.1` | `12` automated Chrome E2E tests (demo, server, `320px` overflow, keyboard ratings, camera, AI stub) |
| **Lint & Format** | ESLint + Prettier | `eslint.config.js`, `.prettierrc` | TypeScript + React Hooks linting and formatting checks |
| **Containers (Prod Parity)** | Podman / Docker + Nginx | `Dockerfile`, `docker-compose.yml`, `nginx.conf`, `nginx.compose.conf` | Multi-stage Nginx static bundle; **Podman** used for container verification only, native localhost for dev/testing |
| **CI/CD** | GitHub Actions | `.github/workflows/ci.yml` | Runs `typecheck`, `lint`, `test`, `test:api`, `test:ml`, `build`, and `test:e2e` on every push/PR to `main` |

---

## 2. System Architecture

```mermaid
flowchart TB
  subgraph Browser["Browser (React + TypeScript + Vite)"]
    UI["Features: Today · Capture · Compare · Vault · Log · Trends · Settings"]
    Core["src/core/ (Pure metrics, habits, backup, date, quality)"]
    Local["Local Store (IndexedDB + localStorage — Demo Mode)"]
    Http["HTTP Store (src/storage/http.ts — Account Mode)"]
  end

  subgraph API["apps/api (FastAPI · 127.0.0.1:8000)"]
    Auth["Auth & Sessions (hashed passwords, SameSite cookie, origin check)"]
    Repo["SQLite DB + Photo Files on Disk (data/)"]
    Suggest["AI Proxy (apps/api/app/suggest.py)"]
  end

  subgraph ML["apps/ml (FastAPI · 127.0.0.1:8001)"]
    Rubric["shared/rubric.json (rubric-v2 prompt)"]
    Parser["Strict JSON & 0-10 Score Validator"]
  end

  Ollama["Local Ollama Server (127.0.0.1:11434 · qwen2.5vl:3b / moondream)"]

  UI --> Core
  UI --> Local
  UI --> Http
  Http -->|"/api/*"| Auth
  Auth --> Repo
  Http -->|"POST /api/photos/:id/suggest"| Suggest
  Suggest -->|"Internal HTTP only"| Rubric
  Rubric --> Ollama
  Ollama --> Parser
  Parser --> Suggest
```

---

## 3. Repository Layout

```text
fitness-tracker/
├── .github/workflows/ci.yml    # Automated CI pipeline
├── apps/
│   ├── api/                    # FastAPI + SQLite localhost backend & tests
│   └── ml/                     # FastAPI + Ollama Vision service, eval.py & tests
├── docs/
│   ├── guides/                 # Interactive HTML app guide & Stitch mockups
│   ├── research/               # Reddit/X research, competitor & demo video notes
│   ├── product/                # Spec, feature matrix, 4-zone rubric, open questions
│   ├── engineering/            # Tech stack, architecture plan, hosting, MLOps, MCP guides
│   └── support/                # Support team handover runbook
├── public/                     # PWA manifest, icon.svg, offline sw.js
├── reports/qa/                 # Playwright, DevTools console & screenshot reports
├── shared/rubric.json          # Shared 4-zone scoring contract
├── src/
│   ├── app/                    # App state hook (useUserData) & shared types
│   ├── core/                   # Pure deterministic TS logic + unit tests
│   ├── features/               # Today, Capture, Compare, Vault, Log, Trends, Settings, Auth
│   └── storage/                # Pluggable Store interface (local vs server HTTP)
├── tests/e2e/                  # Playwright browser E2E suite (12 tests)
├── DESIGN.md                   # Warm Editorial Minimalism tokens & rules
├── Dockerfile / docker-compose.yml / nginx*.conf
└── vercel.json                 # SPA rewrites + HTTP security headers
```

---

## 4. Local Ports & Environment Variables

| Service | Default Address | Key Env Vars |
|---|---|---|
| **Web Frontend (Vite)** | `http://127.0.0.1:5173` | — |
| **Backend API (`apps/api`)** | `http://127.0.0.1:8000` | `ALLOWED_HOSTS`, `MAX_IMAGE_BYTES`, `MAX_IMPORT_BYTES`, `ML_SERVICE_URL` |
| **ML Service (`apps/ml`)** | `http://127.0.0.1:8001` | `OLLAMA_URL` (`http://localhost:11434/api/generate`), `OLLAMA_MODEL` (`moondream` or `qwen2.5vl:3b`), `RUBRIC_PATH` |
| **Ollama Server** | `http://127.0.0.1:11434` | Managed by Ollama daemon |

---

## 5. Key Security & Privacy Controls
- **No third-party cloud uploads:** All accounts, metrics, photos, and AI inference remain on localhost by default.
- **Session & CSRF protection (`apps/api/app/main.py`):** Hashed passwords, `TrustedHostMiddleware`, origin/host match check on all mutating HTTP requests, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and login rate limiting.
- **Strict ML boundary:** Only `apps/api` calls `apps/ml`. The browser never calls `apps/ml` or Ollama directly.
- **Human-in-the-loop AI:** Model outputs are validated against `shared/rubric.json` (exact keys, numeric `0–10`) and shown as *suggestions only* — never saved automatically.
- **HTTP headers (`vercel.json` / `nginx.conf`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.
- **Discreet & Calm Privacy UI:** Blur-by-default (`blur(20px)`), Photo-Only mode (hide scores), Hide weight/BMI toggle, and Discreet mode (`Daily Notes` title/header).
