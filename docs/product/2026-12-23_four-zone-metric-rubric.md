# 4-Zone Photo Metric Rubric & Capture Protocol

**Version:** 1.1.0  
**Date:** 2026-12-23  
**Purpose:** Standardized scoring criteria so manual Phase 1 entries remain consistent and can serve as clean ground-truth labels for Phase 4 ML models.

---

## 1. Standard Capture Protocol

To avoid misleading trends caused by lighting, posture, or hydration:
- **Timing:** Once per week (minimum) or post-workout for bicep pump tracking — always tag `context`: `morning_fasted` | `post_workout_pump` | `other`.
- **Lighting:** Consistent front-facing or overhead room light; avoid harsh shadows changing between weeks.
- **Distance & Angle:** Same floor marker or ghost overlay alignment.
- **Rule:** Never compare a `post_workout_pump` photo directly against a `morning_fasted` photo without flagging the context mismatch.

---

## 2. Zone Scoring Formulas (0–100 Composite)

Every sub-metric is scored **0 to 10**. Inverse metrics (like bloating or chubbiness, where *lower is better*) are inverted as `(10 - score)` before computing the composite index.

### A. Abs (`abs`) — Midsection & Visceral Fat Proxy
| Sub-metric | Direction | Weight | Anchor (0 vs 10) |
|---|---|---|---|
| Subcutaneous Leanness | Higher = leaner | 30% | 0 = heavy midsection layer · 10 = paper-thin skin |
| Bloating / Distension | **Lower = flatter** | 20% | 0 = flat waist · 10 = pronounced distension |
| Six-Pack Definition | Higher = crisper | 30% | 0 = no outline · 5 = upper 2–4 visible · 10 = crisp 6-pack |
| Lower-Ab / Side Tightness | Higher = tighter | 20% | 0 = prominent love handles · 10 = tight V-line |

$$\text{Abs Index} = 10 \times \bigl(0.30\,\text{leanness} + 0.20\,(10 - \text{bloat}) + 0.30\,\text{def} + 0.20\,\text{tightness}\bigr)$$

### B. Biceps (`biceps`) — Arm Size, Vascularity & Definition
| Sub-metric | Direction | Weight | Anchor (0 vs 10) |
|---|---|---|---|
| Apparent Peak / Size | Higher = fuller | 35% | Paired with L/R tape cm for objective scaling |
| Vascularity / Veins | Higher = more visible | 25% | 0 = no veins · 5 = faint bicep vein · 10 = pronounced network |
| Muscle Separation | Higher = sharper | 40% | 0 = smooth arm · 10 = sharp bicep/delt/tricep tie-in |

$$\text{Bicep Index} = 10 \times \bigl(0.35\,\text{size} + 0.25\,\text{vascularity} + 0.40\,\text{separation}\bigr)$$

### C. Full Body (`full_body`) — Overall Composition
| Sub-metric | Direction | Weight | Anchor (0 vs 10) |
|---|---|---|---|
| Overall Leanness | Higher = leaner | 35% | Visual complement to estimated BF% |
| V-Taper / Proportions | Higher = balanced | 25% | Shoulder-to-waist visual silhouette |
| Muscularity / Tone | Higher = athletic | 25% | Overall density & presence |
| Posture & Symmetry | Higher = aligned | 15% | Shoulders level, neutral spine, L/R balance |

$$\text{Physique Index} = 10 \times \bigl(0.35\,\text{leanness} + 0.25\,\text{taper} + 0.25\,\text{muscle} + 0.15\,\text{posture}\bigr)$$

### D. Face (`face`) — Facial Fat, Jawline & Energy / Alertness
| Sub-metric | Direction | Weight | Anchor (0 vs 10) |
|---|---|---|---|
| Facial Chubbiness / Fullness | **Lower = leaner** | 25% | 0 = sharp/hollow cheeks · 10 = pronounced fullness |
| Jawline Definition | Higher = sharper | 30% | 0 = soft/blurred line · 10 = crisp jawline |
| Puffiness / Water Retention | **Lower = fresher** | 15% | Correlates with sleep, sodium, hydration |
| Energy / Alertness | Higher = energetic | 20% | `0–3` = Drowsy/tired · `4–6.5` = Active/steady · `7–10` = Energetic/alert |
| Overall Refreshed Look | Higher = fitter | 10% | Skin tone, rested appearance |

$$\text{Face Index} = 10 \times \bigl(0.25\,(10 - \text{chubbiness}) + 0.30\,\text{jawline} + 0.15\,(10 - \text{puffiness}) + 0.20\,\text{energy} + 0.10\,\text{refreshed}\bigr)$$
