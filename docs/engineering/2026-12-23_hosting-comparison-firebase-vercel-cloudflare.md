# Hosting Comparison for Hobby Projects: Cloudflare vs. Vercel vs. Firebase

**Date:** 2026-12-23  
**Context:** **PhysiqueLog** (`React + TypeScript + Vite` frontend, optional `FastAPI + SQLite` API, local **Ollama Vision** stays on your machine). Goal: **low to zero cost** for a hobby project.

---

## 1. Quick Verdict

- **Best overall $0 option:** **Cloudflare** (Pages + Workers + R2 + D1) — most generous free tier and **zero surprise egress bills**.
- **Best developer experience for React/Vite:** **Vercel** — fastest GitHub preview deploys, cleanest UI, great for frontend portfolios.
- **Best if you want all-in-one Auth + Database + Hosting without running a backend:** **Firebase** — Spark plan is free, though scaling/egress requires watching quotas.

---

## 2. Side-by-Side Comparison (Free Tiers)

| Feature | **Cloudflare (Pages + R2 + D1)** | **Vercel (Hobby)** | **Firebase (Spark)** |
|---|---|---|---|
| **Static Frontend Hosting** | Unlimited bandwidth, unlimited requests | 100 GB bandwidth / month | 10 GB storage, ~360 MB / day transfer |
| **Commercial / Side-Project Policy** | Generous on free plan | **Hobby = non-commercial only** | Allowed within quotas |
| **Database (Free Tier)** | **D1** (SQLite-compatible, 5 GB) | Via partners (Neon/Supabase) | **Firestore** (NoSQL, 1 GiB) |
| **Photo / File Storage (Free Tier)** | **R2** (10 GB, **$0 egress**) | Vercel Blob (small free limit) | Cloud Storage (small free quota / Blaze needed for newer buckets) |
| **Auth** | External (Clerk/Supabase/custom) | External (Clerk/Supabase/custom) | **Built-in Firebase Auth** (50k MAU free) |
| **Backend (`FastAPI`)** | Not native Python container (use Fly.io/Render/Cloud Run) | Serverless functions (Node/Python limited) | Cloud Run (separate billing/Blaze) |
| **Surprise Bill Risk** | **Very low** | Low (hard pause on Hobby) | Medium on Blaze (set budget alerts) |
| **Learning Value (Production)** | DNS, CDN, edge, R2 S3-API, SQLite (D1) | CI/CD previews, Web Vitals | BaaS, Auth rules, NoSQL |

---

## 3. Recommended Setup for PhysiqueLog (When You Deploy Later)

1. **Frontend (`dist/`):** **Cloudflare Pages** (already static Vite, `$0` unlimited bandwidth) — or **Vercel** if you want the fastest GitHub PR preview links (`vercel.json` is already in the repo).
2. **Backend (`apps/api` — FastAPI + SQLite):** Keep on **localhost** while personal. If you ever want multi-device sync, swap SQLite for **Cloudflare D1** or deploy the Podman/Docker image to **Cloud Run / Fly.io**.
3. **Body Photos:** Keep **local-only** first. If you ever add cloud backup, use **Cloudflare R2** (S3-compatible, `$0` egress, client-side encryption recommended).
4. **Vision AI (`apps/ml` — `qwen2.5vl:3b`):** Always stays **local via Ollama** — cloud GPUs are the only part that would actually cost real money.
