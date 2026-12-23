# PhysiqueLog — Product Specification

**Version:** 1.1.0  
**Date:** 2026-12-23  
**Status:** Pushed to `main` (`origin/main`) with 10-month synthetic dataset (`Arjun` & `Karthik`, 40 optimized JPEGs), live `qwen2.5vl:3b` benchmark (`MAE 1.94`), Discreet mode, Weekly view, Milestone roadmap, Guidance card, Change password, ESLint/Prettier CI, and support handover docs. Phase detail and test results: [architecture and phased plan](../engineering/2026-12-23_architecture-and-production-plan.md).

**Status key** (describes `main`): **Done** = built and covered by an automated test · **Built** = built, not tested or not verified against the real thing · **Partial** · **Not built** · **Excluded** = deliberately out.

---

## 1. Vision and research basis

From the Reddit and X/Twitter research ([deep research report](../research/2026-12-23_deep-research-photo-tracking-and-lazy-ux.md)):
- **Main differentiator:** a private, four-zone photo progress tracker (**Abs, Biceps, Full Body, Face**) built around consistent capture and honest body-composition proxies.
- **Second differentiator:** an anti-guilt, beginner and "too lazy to exercise" experience (mini-milestones, neutral tone, valid rest days, opt-out streaks, tiny wins).
- **Visceral fat:** only MRI or CT measure it. The app uses waist-to-height ratio, South Asian waist cutoffs and visual scores, always labelled as estimates.
- **Defaults:** metric units, South Asian BMI and waist cutoffs, male, 166 cm, with a global option.

## 2. Requirements from the project owner

| ID | Requirement | Status |
|---|---|---|
| O1 | End-to-end app with a real backend and frontend | Done |
| O2 | Backend runs on localhost only: FastAPI + SQLite, photos as files, real accounts, hashed passwords | Done |
| O3 | Backend is the source of truth; existing browser data is imported once | Done. Browser-only "demo mode" remains for trying the app |
| O4 | Metric units by default | Done |
| O5 | Manual 0–10 scoring first, then local Ollama vision suggestions, small model first | Built. No vision model is installed, so never run against a real model |
| O6 | Dockerfile, Vercel/Cloudflare config and CI for production parity, with no remote deploy | Partial. Compose and new CI not yet run |
| O7 | Spec, plan and an HTML guide explaining the app, code, architecture, features and evaluation | Spec and plan current. **The HTML guide is out of date** |
| O8 | Complete all phases and tasks | Partial. See section 9 |

## 3. Sections and features

Six sections plus a Settings drawer ([DESIGN.md](../../DESIGN.md)). Bottom tab bar on phones, pills on desktop, down to 320px.

### Today
| Requirement | Status |
|---|---|
| Non-Zero Day check-in in two taps or fewer, rest day valid | Done |
| Full habit list (walk 5/10/20, stretch or desk break, and others) | Partial: five options |
| 2/5/10 minute no-equipment menu | Built |
| Mini-milestones about 4 kg apart, tracked on the trend weight, optional non-food reward | Done |
| Trend weight with a calm direction statement; one main next action | Done |
| Optional streak with freeze days, off by default | Done |
| Weekly dot view | Not built |
| Beginner guidance cards (walking, protein, hydration, spot reduction) | Not built |

### Capture
| Requirement | Status |
|---|---|
| Zone, album (official or pump), context, camera distance, lighting, context chips | Done. Lighting values differ from the contract in section 5 |
| File upload, re-encoded (max 2048px, location data removed) | Done |
| Camera with ghost overlay, opacity, thirds and centre grid, 3/5/10 s timer | Done with a synthetic camera; **not tried on a physical camera** |
| Clear fallback when the camera is denied | Done |
| Level guide; full distance and lighting checklist | Partial: one text tip |
| Bulk import with zoom and pan against the baseline | Done |
| Blur and exposure warnings | Built |

### Compare
| Requirement | Status |
|---|---|
| Wipe, side-by-side with date/weight/waist, cross-fade | Done |
| Context and camera-distance mismatch warnings | Done |
| Timelapse of official photos with date/weight stamp and speed control, WebM | Done |
| GIF export | Not built |

### Vault
| Requirement | Status |
|---|---|
| Zone and album filters, blur by default | Done. The blur choice is not remembered |
| Rate or re-rate a saved photo; delete with confirmation | Done |
| AI suggestion shown beside your score, saved only when you choose | Done with a mocked reply |
| Photo-only mode hides scores everywhere | Done |

### Log
| Requirement | Status |
|---|---|
| Weight and tape entry (waist, neck, hip, chest, biceps), notes, one-tap chips | Done |
| Edit and delete entries | Done |
| Note explaining short-term water-weight jumps | Not built |
| Thigh measurement | Not built |

### Trends and milestones
| Requirement | Status |
|---|---|
| Time-aware 7-day trend, BMI, waist-to-height, Navy body fat, waist cutoff | Done |
| Four zone charts using official photos only; face energy line | Done |
| Recomposition detector | Partial: compares first and latest only |
| Milestone roadmap view | Not built here (next milestone is on Today) |
| Cross-metric correlation notes | Not built |

### Settings, account and data
| Requirement | Status |
|---|---|
| Profile, cutoffs, check-in cadence, reward | Done |
| Hide weight and BMI, photo-only, streak toggle | Done |
| Discreet mode | Not built |
| Register, sign in, sign out, delete account | Done |
| Change or reset password | Not built |
| JSON backup with images; validated, confirmed import | Done |
| Server zip export (`GET /api/export`) | Built; no button for it |
| Copy browser data into an account, repeatable, browser copy kept until you delete it | Done |

## 4. Metrics and photo rubric

- Weight trend: `alpha = 1 - 0.75^days` (at least one day).
- BMI (South Asian or WHO), waist-to-height (target under 0.50), U.S. Navy body fat.
- Rubric, defined once in [`shared/rubric.json`](../../shared/rubric.json) and used by the app, API and model service. Anchors: [rubric document](2026-12-23_four-zone-metric-rubric.md).
  - **Abs:** leanness 30, bloating 20 (lower is better), definition 30, lower-ab tightness 20.
  - **Biceps:** size 35, vascularity 25, separation 40.
  - **Full body:** leanness 35, V-taper 25, muscularity 25, posture 15.
  - **Face:** chubbiness 25 (lower), jawline 30, puffiness 15 (lower), energy 20, refreshed 10.
- A composite exists only when every item of a zone is rated.

## 5. Photo data contract

| Field | Values as built |
|---|---|
| `zone` | `abs`, `biceps`, `full_body`, `face` |
| `albumType` | `official`, `motivation_pump` |
| `context` | `morning_fasted`, `post_workout_pump`, `other` |
| `cameraType` | `rear_distance`, `front_close`, `imported` |
| `lighting` | `daylight`, `indoor`, `dim` (earlier draft: `diffuse_natural`, `room_consistent`, `overhead_harsh`, `other`; **to be decided**) |
| `tags` | the chip labels |
| `scores` | your ratings, empty when unrated |
| `scoreSource` | `human` or `ai_accepted` |
| AI suggestion | stored separately: model, prompt version, status, scores, your scores at the time, latency |

## 6. Privacy and security requirements

| Requirement | Status |
|---|---|
| Services bind to 127.0.0.1; no cloud upload | Done |
| scrypt password hashes (stdlib, replacing the planned argon2id); `httpOnly`, `SameSite=Strict` cookie | Done |
| Login rate limit | Done (per email, resets on restart). Registration is not limited |
| Every query limited to the signed-in user | Done, tested with two users |
| Origin and Host checks | Done |
| JPEG/PNG/WebP only, size and pixel caps, metadata stripped, random file names | Done |
| Database and photos outside Git and never web-served | Done |
| Encryption at rest | Not built. Relies on your disk encryption |
| Account data and photos never cached by the service worker | Built |

## 7. Platform and quality

| Requirement | Status |
|---|---|
| Responsive to 320px, 44px tap targets | Done (overflow tested) |
| Full keyboard use | Partial: not walked through end to end |
| Automated accessibility checks | Not built |
| PWA works offline | Not built: app files are not cached |
| Android app (Capacitor), biometric lock, gentle reminders | Not built, **low priority**. Needs a Java runtime and a decision on how a phone reaches the API |
| ESLint and Prettier | Not built (needs a package download) |

## 8. Non-goals
- Calorie or food database; rep-by-rep gym log; medical or MRI-equivalent claims; social feeds, ads, guilt notifications.
- Offline sync and remote deployment in this version.

## 9. Open items
1. Push `main` to GitHub.
2. Run a real vision model, then collect at least 30 rated photos per zone before reading any accuracy figure.
3. Run the compose stack and the new CI.
4. Critique and accessibility pass on the UI, and a test on a real camera.
5. The "Not built" and "Partial" rows above.

**Known limitations:** backups over 200 MB cannot be re-imported; browser data is only visible at the exact address it was saved on; if you accept AI scores and then edit them, they count as yours although you saw the suggestion.
