import json
from datetime import date as Date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from pydantic.alias_generators import to_camel

from .config import RUBRIC_PATH

RUBRIC: dict = json.loads(RUBRIC_PATH.read_text())
ZONE_KEYS = {zone: [f["key"] for f in meta["fields"]] for zone, meta in RUBRIC.items()}

Zone = Literal["abs", "biceps", "full_body", "face"]


class Camel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, extra="ignore", allow_inf_nan=False
    )


def _check_date(value: str) -> str:
    Date.fromisoformat(value)
    if len(value) != 10:
        raise ValueError("date must be YYYY-MM-DD")
    return value


class Profile(Camel):
    height_cm: float = Field(ge=0, le=300)
    sex: Literal["male", "female"]
    age: int | None = Field(None, ge=0, le=130)
    population: Literal["south_asian", "global"] = "south_asian"
    target_weight_kg: float | None = Field(None, ge=0, le=500)


class Preferences(Camel):
    photo_only_mode: bool = False
    hide_bmi_weight: bool = False
    streaks_enabled: bool = False
    discreet_mode: bool = False
    check_in_cadence_days: int = Field(14, ge=1, le=365)
    reward_label: str | None = Field(None, max_length=120)


Measure = float | None
Tags = list[str] | None


class BodyEntry(Camel):
    id: str = Field(min_length=1, max_length=80)
    date: str
    weight_kg: float = Field(gt=0, le=700)
    waist_cm: Measure = Field(None, ge=0, le=400)
    neck_cm: Measure = Field(None, ge=0, le=200)
    hip_cm: Measure = Field(None, ge=0, le=400)
    chest_cm: Measure = Field(None, ge=0, le=400)
    bicep_left_cm: Measure = Field(None, ge=0, le=200)
    bicep_right_cm: Measure = Field(None, ge=0, le=200)
    notes: str | None = Field(None, max_length=2000)
    tags: Tags = None

    _date = field_validator("date")(_check_date)


class PhotoEntry(Camel):
    id: str = Field(min_length=1, max_length=80, pattern=r"^[A-Za-z0-9_-]+$")
    date: str
    zone: Zone
    context: Literal["morning_fasted", "post_workout_pump", "other"]
    album_type: Literal["official", "motivation_pump"] | None = None
    camera_type: Literal["rear_distance", "front_close", "imported"] | None = None
    lighting: str | None = Field(None, max_length=80)
    tags: Tags = None
    scores: dict[str, float] = Field(default_factory=dict)
    score_source: Literal["human", "ai_accepted"] | None = None
    notes: str | None = Field(None, max_length=2000)

    _date = field_validator("date")(_check_date)

    @model_validator(mode="after")
    def scores_match_rubric(self):
        for key, value in self.scores.items():
            if key not in ZONE_KEYS[self.zone] or not 0 <= value <= 10:
                raise ValueError(f"invalid score {key}")
        return self


class Credentials(Camel):
    email: str = Field(min_length=3, max_length=200, pattern=r"^[^@\s]+@[^@\s]+$")
    password: str = Field(min_length=8, max_length=200)


class Password(Camel):
    password: str = Field(min_length=1, max_length=200)


class HabitDay(Camel):
    items: list[str] = Field(max_length=50)


class ImportBundle(Camel):
    version: Literal[1, 2]
    profile: Profile
    body_entries: list[BodyEntry]
    photo_entries: list[PhotoEntry]
    images: dict[str, str] = Field(default_factory=dict)
    habits: dict[str, list[str]] | None = None
    preferences: Preferences | None = None

    @field_validator("habits")
    @classmethod
    def habit_dates(cls, value):
        for key in value or {}:
            _check_date(key)
        return value

    @model_validator(mode="after")
    def unique_ids(self):
        for entries in (self.body_entries, self.photo_entries):
            if len({e.id for e in entries}) != len(entries):
                raise ValueError("an id repeats")
        return self
