import os
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
MAX_IMAGE_BYTES = 15 * 1024 * 1024
MAX_IMAGE_SIDE = 4096
MAX_IMPORT_BYTES = 280 * 1024 * 1024  # a 200 MB backup plus headroom
SESSION_DAYS = 30
RUBRIC_PATH = Path(os.getenv("RUBRIC_PATH", REPO / "shared" / "rubric.json"))


def data_dir() -> Path:
    return Path(os.getenv("DATA_DIR", REPO / "data"))


def ml_url() -> str:
    return os.getenv("ML_URL", "http://127.0.0.1:8001")


def allowed_hosts() -> list[str]:
    return os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1,[::1],api").split(",")
