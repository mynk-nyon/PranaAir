"""Location, Indian city presets, and geocoding search schemas."""

from typing import Literal

from pydantic import BaseModel, Field


class LocationInfo(BaseModel):
    """Geographic location metadata used across environmental queries."""

    name: str = Field(..., min_length=1, max_length=120)
    city: str = Field(..., min_length=1, max_length=100)
    state: str = Field(default="", max_length=100)
    country: str = Field(default="India", max_length=80)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    source: Literal["preset", "geocoding", "browser_geolocation"] = "preset"


class CityPreset(LocationInfo):
    """Curated major Indian city with winter smog context."""

    id: str
    region_note: str
    population_context: str


class LocationSearchResponse(BaseModel):
    """Geocoding search results response."""

    query: str
    results: list[LocationInfo]
    provider: str
