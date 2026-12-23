# AI features test report

**Date:** 2026-12-23 · **Commit:** `6dc48a5` (`apps/` and `shared/` unchanged during the test) · **Machine:** Apple M5, 24 GB · **Models tested:** `moondream:latest` and `qwen2.5vl:3b`, prompt `rubric-v2`

## Verdict

**The plumbing works. Neither model is good enough to judge progress.** Both return valid JSON every time, and both score a plain grey image as if it were a person.

- `moondream` (the code's default) barely looks at the photo. All 20 biceps photos got `8, 8, 8`.
- `qwen2.5vl:3b` is clearly better, mostly on face scores. It still gives only two different answers per zone, and a grey image gets the most common biceps answer.

## Results

| Area | `moondream` | `qwen2.5vl:3b` |
|---|---|---|
| Complete 0–10 JSON on demo photos | 40 of 40 | 40 of 40 |
| Rejects or flags a grey image | **Fail** | **Fail** |
| Different answers across 20 face / 20 biceps photos | 3 / 1 | 2 / 2 |
| Mean error, face (lower is better) | 2.04 | 1.30 |
| Mean error, biceps | 2.39 | 1.58 |
| Same photo, same answer (8 photos, 4 runs) | Yes | Yes |
| Speed, median / p95 | 1.8 s / 2.6 s | 7.3 s / 8.9 s |

Same answer every time means little when a model has so few answers.

**The app around the model**, the same with both models:

| Check | Result |
|---|---|
| Model service unit tests | 11 of 11 pass |
| API tests (includes suggestion storage) | 12 of 12 pass |
| Suggestion leaves saved scores unchanged | Pass |
| Accepted AI scores excluded from evaluation | Pass |
| Re-rating after seeing a suggestion excluded | **Fail** |
| Bad model reply | Pass (API returns 502, scores unchanged) |
| Ollama off, model service off | Pass (API returns 503, scores unchanged) |

**Live UI flow** (`qwen2.5vl:3b`, one biceps photo): **pass**. The suggestion appeared next to the saved ratings. "Keep mine" left the score at 75. "Use AI scores" changed it to 69.5, labelled "AI scores accepted", and it was still there after a reload.

## Does the model look at the photo?

| Input | Zone asked | `moondream` | `qwen2.5vl:3b` |
|---|---|---|---|
| The 20 biceps photos | biceps | `8, 8, 8` (all 20) | `8, 7, 6` (13) or `7, 6, 7` (7) |
| The 20 face photos | face | `7, 8, 7, 8, 8` (12) and two others | `5, 8, 3, 7, 8` (11) or `5, 7, 3, 6, 7` (9) |
| Plain grey image | biceps | `0.5, 0.6, 0.8` | `8, 7, 6` |
| Plain grey image | face | `8, 8, 8, 8, 8` | `5, 8, 3, 6, 7` |
| Plain grey image | full body | `8, 8, 8, 8` | `8, 7, 9, 9` |
| Plain grey image | abs | `0.5, 0.6, 0.6, 0.7` | `8, 2, 7, 9` |
| A face photo | biceps | `8, 8, 8` | `5, 3, 4` |
| A biceps photo (it also shows the face) | face | `7, 8, 7, 8, 8` | `5, 7, 3, 6, 8` |

`qwen2.5vl:3b` did react to a face photo sent as biceps, scoring it lower than any real biceps photo. The second wrong-photo case is not a fair test, because that photo contains a face.

None of the demo photos came back on a 0–1 scale. `moondream` still did that on two grey images, and the parser accepts those values as 0–10 scores.

## Agreement with the demo scores

The demo scores in `src/storage/syntheticSeed.json` are **made up for the demo, not ratings of these photos**. These figures measure agreement with them, not accuracy. Mean absolute error:

| Zone (20 photos) | `moondream` | `qwen2.5vl:3b` | Always answer 5 | Always answer each item's average |
|---|---|---|---|---|
| Face | 2.04 | 1.30 | 1.75 | 1.28 |
| Biceps | 2.39 | 1.58 | 1.43 | 1.16 |

The "average" column is calculated from the same 20 photos it is scored on, which flatters it. "Always 5" has no such advantage.

- **Face:** `qwen2.5vl:3b` beats "always 5" and about ties the average. Its energy and refreshed scores rise from the first month to the last, as the smile in the photos does.
- **Biceps:** both models are worse than "always 5".

`apps/ml/eval.py` ran on both test databases and correctly reported too little data (fewer than 30 rated photos per zone).

## The earlier `qwen2.5vl:3b` figure

The MLOps blueprint (uncommitted edit) reports an error of 1.94 on 8 demo images. **This run reproduced it exactly.** Always answering 5 scores 2.12 on the same 8 images, so it is only slightly better, and that benchmark had no grey-image check.

## Bugs found

1. **Meaningless suggestions are shown as real ones.** Nothing rejects a reply given for a blank image, or one that barely changes between photos.
2. **Evaluation can be contaminated.** Suggest, save your own rating, then suggest again: that rating is stored as `human_scores_before`, although you had already seen the model's answer.
3. **The complete-JSON rate is wrong.** A failed reply is recorded without a prompt version, so `eval.py` puts it in a separate `unknown` group. The real group always shows 100%.
4. **Docs disagree with the code on the default model.** `apps/ml/main.py` and `docker-compose.yml` use `moondream`. The uncommitted `README.md` and the v1.0.0 release notes name `qwen2.5vl:3b`.

## Not tested

- Quality for abs and full body: there are no demo photos for those zones.
- Real photos with your own ratings, which is the only way to measure accuracy.
- Any other model or prompt.
- The model service in a container.

## Memory

The first `moondream` run was stopped twice by the 80% memory guard (80.4% and 82.8%) and resumed from its saved results. The `qwen2.5vl:3b` run had the limit raised to 95% on the project owner's instruction and finished without being stopped; memory read 79.5% at the end. Both models were unloaded afterwards.

## Recommended next steps

1. Keep the experimental label (added to the app after this test, not yet committed) until a model passes the grey-image check.
2. Make `qwen2.5vl:3b` the default if the feature stays. It is better, at about four times the wait.
3. Add a blank-image check to the evaluation, so no model is accepted without it.
4. Fix bugs 2 and 3, then rate at least 30 real photos per zone **before** asking for suggestions.

## Run it again

The script uses a throwaway database and only the demo photos in `public/synthetic/`. Nothing leaves your computer. It needs Ollama running, and it resumes if stopped. The demo photos and `syntheticSeed.json` are not committed yet, so checking out `6dc48a5` alone cannot reproduce this test.

```bash
memguard run -- uv run --python 3.12 --with-requirements apps/api/requirements.txt --with-requirements apps/ml/requirements.txt --with httpx python scripts/ai-feature-test.py qwen2.5vl:3b /tmp/ai-test/qwen
```
