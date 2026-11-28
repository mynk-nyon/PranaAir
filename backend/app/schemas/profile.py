"""Household lifestyle profile and evaluator sample scenario schemas."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.location import LocationInfo

ProfileType = Literal[
    "daily_commuter",
    "working_parent",
    "family_young_children",
    "senior_citizen",
    "outdoor_athlete",
    "student",
    "general_household",
]

CommuteMethod = Literal[
    "solo_car",
    "solo_two_wheeler",
    "metro_rail",
    "public_bus",
    "carpool",
    "walk_cycle",
    "remote_hybrid",
]

OutdoorFrequency = Literal["minimal", "moderate", "daily_active"]


class HouseholdProfile(BaseModel):
    """Non-sensitive personalization context for tailored air quality guidance."""

    profile_type: ProfileType = "general_household"
    commute_method: CommuteMethod = "metro_rail"
    work_schedule: str = Field(default="09:00 - 18:00", min_length=3, max_length=60)
    outdoor_frequency: OutdoorFrequency = "moderate"
    has_air_purifier: bool = False
    household_size: int = Field(default=3, ge=1, le=20)
    commute_distance_km_one_way: float = Field(default=12.0, ge=0.0, le=150.0)
    budget_preference: Literal["low_cost", "balanced", "comprehensive"] = "balanced"
    notes: str = Field(default="", max_length=300)


class EvaluatorScenario(BaseModel):
    """One-click sample scenario that loads a city + profile and fetches live AQI."""

    id: str
    title: str
    subtitle: str
    highlight_pillar: str
    location: LocationInfo
    profile: HouseholdProfile
