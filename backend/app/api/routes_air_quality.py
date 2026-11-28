"""Live air quality, Indian cities, locality geocoding, and evaluator scenario endpoints."""

from typing import Literal

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_air_quality_provider
from app.schemas.air_quality import AirQualitySnapshot
from app.schemas.location import CityPreset, LocationInfo, LocationSearchResponse
from app.schemas.profile import EvaluatorScenario
from app.services.air_quality_provider import AirQualityProvider
from app.services.location_service import (
    get_curated_cities,
    get_evaluator_scenarios,
    search_indian_localities,
)

router = APIRouter(prefix="/api", tags=["Air Quality & Locations"])


@router.get("/air-quality", response_model=AirQualitySnapshot)
async def get_air_quality(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
    name: str = Query(default="Selected Location", min_length=1, max_length=120),
    city: str = Query(default="Selected City", min_length=1, max_length=100),
    state: str = Query(default="", max_length=100),
    timezone: str = Query(default="Asia/Kolkata", max_length=64),
    source: Literal["preset", "geocoding", "browser_geolocation"] = Query(default="preset"),
    provider: AirQualityProvider = Depends(get_air_quality_provider),
) -> AirQualitySnapshot:
    """Retrieve live environmental air quality and forecast data for exact coordinates."""
    location = LocationInfo(
        name=name,
        city=city,
        state=state,
        country="India",
        latitude=lat,
        longitude=lon,
        timezone=timezone,
        source=source,
    )
    return await provider.fetch_air_quality(location)


@router.get("/locations/cities", response_model=list[CityPreset])
async def list_indian_cities() -> list[CityPreset]:
    """Return curated major Indian cities."""
    return get_curated_cities()


@router.get("/locations/search", response_model=LocationSearchResponse)
async def search_locations(
    q: str = Query(..., min_length=2, max_length=80),
) -> LocationSearchResponse:
    """Search Indian localities and neighborhoods via geocoding."""
    return await search_indian_localities(q)


@router.get("/scenarios", response_model=list[EvaluatorScenario])
async def list_evaluator_scenarios() -> list[EvaluatorScenario]:
    """Return one-click evaluator sample scenarios."""
    return get_evaluator_scenarios()
