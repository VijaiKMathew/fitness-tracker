"""Hexagonal / Clean Architecture port interfaces for PhysiqueLog API.

Defines the contracts between API routes (domain orchestration) and concrete
infrastructure adapters (SQLite repo, local disk images, Ollama ML service).
Keeping these as `Protocol`s preserves zero runtime overhead while making
future swaps (PostgreSQL/D1, S3/R2, alternative VLMs) isolated to adapters.
"""

from typing import Protocol

from .schemas import BodyEntry, PhotoEntry, Preferences, Profile


class BodyAndPhotoRepository(Protocol):
    """Port for per-user persistence (current adapter: SQLite in `repo.py`)."""

    def list_body(self, con, user_id: str) -> list[BodyEntry]: ...
    def list_photos(self, con, user_id: str) -> list[PhotoEntry]: ...
    def get_profile(self, con, user_id: str) -> dict: ...
    def set_profile(
        self, con, user_id: str, profile: Profile | None, preferences: Preferences | None
    ) -> None: ...
    def get_habits(self, con, user_id: str) -> dict[str, list[str]]: ...
    def set_habits(self, con, user_id: str, date: str, items: list[str]) -> None: ...


class VisionSuggester(Protocol):
    """Port for AI rubric suggestion (current adapter: `suggest.ask_model`)."""

    def __call__(self, zone: str, image: bytes) -> dict: ...
