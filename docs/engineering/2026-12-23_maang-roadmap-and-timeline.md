# MAANG-Style Product, Engineering & MLOps Roadmap

**Version:** 1.0.0  
**Date:** 2026-12-23  
**Scope:** How a FAANG/MAANG-style organization (Staff/Principal Eng + PM + Design + Privacy/Legal + Applied ML + SRE) takes **PhysiqueLog** from a local-first MVP to a globally scalable, privacy-compliant consumer app.

---

> **Note (2026-12-23):** this is a learning reference for how a large team would scale the app. The order actually being built is in the [architecture plan](2026-12-23_architecture-and-production-plan.md).

## 1. Visual Timeline (36 Weeks / ~9 Months)

```mermaid
flowchart LR
  P0["Phase 0: Discovery & PRD<br/>(Weeks 1-2)"] --> P1["Phase 1: Core MVP<br/>(Weeks 3-6)"]
  P1 --> P2["Phase 2: Backend, Privacy & Beta<br/>(Weeks 7-14)"]
  P2 --> P3["Phase 3: On-Device/Server Vision ML<br/>(Weeks 15-24)"]
  P3 --> P4["Phase 4: Scale, SRE & Launch<br/>(Weeks 25-36)"]
```

---

## 2. Phase-by-Phase Breakdown

### Phase 0 — Discovery, Clinical Review & PRD (Weeks 1–2)
- **Deliverables:** PRD, RFC/Architecture Design Doc, Data Privacy Impact Assessment (DPIA), UX wireframes.
- **Key Decisions:**
  - Population-specific cutoffs (e.g., South Asian BMI ≥ 23 overweight / ≥ 25 obese, waist ≥ 90 cm male / ≥ 80 cm female).
  - Legal/Regulatory boundary: **wellness & fitness tracking only**, never medical/MRI visceral-fat claims.
  - North-Star Metric: **Week-8 Retention of Weekly Check-in Users** (photo + weight log).

### Phase 1 — Local-First Core MVP & Design System (Weeks 3–6)
- **Engineering:** Pure domain metrics package (`metrics`), pluggable storage interface (`StorageAdapter`), React/TypeScript web app, unit tests, CI/CD (`typecheck`, `test`, `build`, container image).
- **Design:** Tokenized `DESIGN.md`, WCAG AA contrast, 320px responsive layout, keyboard-only navigation, privacy blur-by-default.
- **Exit Gate:** Dogfooded internally by 20–50 testers; zero P0 bugs; < 200ms core interaction latency.

### Phase 2 — Cloud Platform, Security & Closed Beta (Weeks 7–14)
- **Backend & Storage:** Multi-region API, PostgreSQL (row-level security), encrypted S3/R2 object storage with short-lived pre-signed URLs, zero raw body photos in logs or telemetry.
- **Auth & Privacy:** Passkey / OAuth2, client-side encryption option (E2EE for photo vault), GDPR/DPDP Act (India) one-click **Export & Hard Delete**.
- **Observability:** OpenTelemetry traces, structured logs, error tracking (Sentry), SLO dashboards (99.9% API availability, p95 upload < 1.5s).
- **Beta Cohort:** 500–2,000 opted-in users across South Asian & global cohorts; measure drop-off at photo upload & scoring.

### Phase 3 — Vision ML Pipeline & MLOps (Weeks 15–24)
- **Data Flywheel:** Consented, anonymized, labeled pairs (human 0–10 rubric scores + capture context `morning_fasted` / `post_workout_pump`).
- **Model Progression:**
  1. **Baseline:** Pose/landmark detection (alignment & ghost-overlay automation + blur/lighting quality gate).
  2. **VLM Scoring Prototype:** Local **Ollama Vision** small model → larger model benchmark behind a decoupled **FastAPI** inference service.
  3. **Production Eval Harness:** Track **MAE** and **Spearman rank correlation** vs. human labels, subgroup fairness across skin tones, body types, and genders.
- **Rollout Safety:** Shadow mode → 5% canary → human-in-the-loop suggestions (never overwrite user scores silently).

### Phase 4 — Scale, Reliability & Public Launch (Weeks 25–36)
- **Multi-App Monorepo:** Share `packages/metrics` and `packages/ui` across Web, iOS/Android, and internal Eval Dashboard.
- **SRE & Release Engineering:** Blue/green or canary deploys, automated rollback on SLO burn, load testing (10k concurrent check-ins), disaster-recovery drills (RPO < 5 min, RTO < 30 min).
- **Security Hardening:** Third-party penetration test, SBOM generation, automated dependency scanning, bug-bounty readiness.
- **Growth & Experimentation:** A/B test onboarding checklists and recomposition insight banners while maintaining strict privacy guardrails.

---

## 3. Team Topology (Solo → MAANG Scale)

| Role | Phase 1 (Solo/You) | Phase 4 (MAANG Squad) |
|---|---|---|
| Product & Design | You + `DESIGN.md` | 1 PM, 1 Staff Product Designer |
| Frontend / Mobile | React + Vite | 2 Web, 2 Mobile (iOS/Android) |
| Backend / Platform | Local adapter + Docker | 2 Backend/Platform Engineers |
| ML / MLOps | Local Ollama Vision | 2 Applied ML + 1 MLOps Engineer |
| SRE / Security / Legal | GitHub Actions CI + blur toggle | Shared SRE, Privacy Eng, Legal Counsel |

---

## 4. How to Practice This Solo (Your Personal Learning Track)
1. **Weeks 1–2:** Finish Phase 1 MVP polish + **Git repo + GitHub Actions CI** running cleanly on every PR.
2. **Weeks 3–4:** Add **Ghost Camera Overlay** + **Recomposition Detector** + Playwright E2E smoke test.
3. **Weeks 5–6:** Build the **FastAPI + local Ollama Vision** microservice (small model first, then larger) and log MAE vs. your manual scores.
4. **Weeks 7–8:** Deploy frontend to **Vercel / Cloudflare Pages** and verify **Docker** production build parity.
