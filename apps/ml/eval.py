"""Lightweight MLOps evaluation harness for PhysiqueLog Vision models.

Computes Mean Absolute Error (MAE) between human ground-truth 0-10 scores
and local Ollama Vision predictions.
"""

from typing import Dict


def compute_mae(
    human_scores: Dict[str, float], model_scores: Dict[str, float]
) -> float | None:
    keys = [k for k in human_scores if k in model_scores]
    if not keys:
        return None
    total = sum(abs(float(human_scores[k]) - float(model_scores[k])) for k in keys)
    return round(total / len(keys), 3)


if __name__ == "__main__":
    sample_human = {"chubbiness": 6.0, "jawline": 4.5, "puffiness": 4.5, "energy": 7.5}
    sample_model = {"chubbiness": 5.5, "jawline": 5.0, "puffiness": 4.0, "energy": 7.0}
    print(f"Sample MAE (0-10 scale): {compute_mae(sample_human, sample_model)}")
