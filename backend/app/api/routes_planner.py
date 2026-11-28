"""Personalized Daily Action Planner, Smart Commute Advisor, and Indoor Air Guide endpoints."""

from fastapi import APIRouter, Depends

from app.api.dependencies import get_air_quality_provider
from app.schemas.location import LocationInfo
from app.schemas.recommendations import (
    CommuteAdvisorRequest,
    CommuteAdvisorResponse,
    DailyActionPlanResponse,
    IndoorAirGuideResponse,
    PlannerRequest,
)
from app.services.air_quality_provider import AirQualityProvider
from app.services.recommendation_engine import (
    generate_commute_comparison,
    generate_daily_action_plan,
    generate_indoor_air_guide,
)

router = APIRouter(prefix="/api", tags=["Recommendations"])


async def _resolve_snapshot(request: PlannerRequest, provider: AirQualityProvider):
    if request.air_quality_override is not None:
        return request.air_quality_override
    location = LocationInfo(
        name=request.city,
        city=request.city,
        state=request.state,
        country="India",
        latitude=request.latitude,
        longitude=request.longitude,
        timezone="Asia/Kolkata",
        source="preset",
    )
    return await provider.fetch_air_quality(location)


@router.post("/planner/daily", response_model=DailyActionPlanResponse)
async def build_daily_action_plan(
    request: PlannerRequest,
    provider: AirQualityProvider = Depends(get_air_quality_provider),
) -> DailyActionPlanResponse:
    """Generate personalized Morning, Afternoon, and Evening action plan from live readings."""
    snapshot = await _resolve_snapshot(request, provider)
    return generate_daily_action_plan(snapshot, request.profile)


@router.post("/commute/compare", response_model=CommuteAdvisorResponse)
async def compare_commute_modes(
    request: CommuteAdvisorRequest,
    provider: AirQualityProvider = Depends(get_air_quality_provider),
) -> CommuteAdvisorResponse:
    """Compare commute options separating tailpipe emissions from personal inhalation exposure."""
    location = LocationInfo(
        name=request.city,
        city=request.city,
        state="",
        country="India",
        latitude=request.latitude,
        longitude=request.longitude,
        timezone="Asia/Kolkata",
        source="preset",
    )
    snapshot = await provider.fetch_air_quality(location)
    return generate_commute_comparison(snapshot, request.profile, request.one_way_distance_km)


@router.post("/indoor/guide", response_model=IndoorAirGuideResponse)
async def build_indoor_air_guide(
    request: PlannerRequest,
    provider: AirQualityProvider = Depends(get_air_quality_provider),
) -> IndoorAirGuideResponse:
    """Return personalized indoor air quality optimization steps grounded in outdoor AQI."""
    snapshot = await _resolve_snapshot(request, provider)
    return generate_indoor_air_guide(snapshot, request.profile)
