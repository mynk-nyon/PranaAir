"""Schemas for Daily Action Planner, Smart Commute Advisor, and Indoor Air Guide."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.air_quality import AirQualitySnapshot
from app.schemas.profile import HouseholdProfile


class ActionRecommendationItem(BaseModel):
    """Structured recommendation card enforcing evidence & uncertainty disclosure."""

    pillar: Literal[
        "Low-Emission Daily Routines",
        "Indoor Air Quality Optimization",
        "Sustainable Alternatives & Impact",
    ]
    title: str
    recommended_action: str
    reason: str
    supporting_data: str
    expected_benefit: str
    limitations_or_uncertainty: str
    priority: Literal["high", "medium", "low"]


class TimeBlockPlan(BaseModel):
    """Morning, Afternoon, or Evening action block."""

    period: Literal["morning", "afternoon", "evening"]
    label: str
    time_window: str
    window_outlook: str
    estimated_pm2_5_range: str | None = None
    recommendations: list[ActionRecommendationItem]


class DailyActionPlanResponse(BaseModel):
    """Full personalized daily action plan grounded in live environmental readings."""

    city: str
    profile_type: str
    generated_at_utc: str
    aqi_summary: str
    source_provider: str
    time_blocks: list[TimeBlockPlan]
    generation_mode: Literal["gemini_ai", "deterministic_engine"]


class CommuteComparisonOption(BaseModel):
    """Comparison row for a commute mode with explicit emissions vs exposure distinction."""

    mode: str
    label: str
    estimated_co2_kg_round_trip: float
    co2_savings_vs_solo_car_kg: float
    relative_pollution_exposure: Literal["low", "moderate", "elevated", "high"]
    exposure_rationale: str
    advantages: list[str]
    disadvantages: list[str]
    is_recommended: bool


class CommuteAdvisorRequest(BaseModel):
    """Input parameters for personalized commute comparison."""

    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    city: str = Field(..., min_length=1, max_length=100)
    profile: HouseholdProfile
    one_way_distance_km: float = Field(default=12.0, ge=0.5, le=150.0)
    commute_days_per_week: int = Field(default=5, ge=1, le=7)


class CommuteAdvisorResponse(BaseModel):
    """Commute advisor response with documented emission factors and air quality context."""

    city: str
    one_way_distance_km: float
    current_pm2_5: float | None = None
    current_us_aqi: int | None = None
    recommended_mode: str
    recommendation_summary: str
    emissions_vs_exposure_note: str
    calculation_assumptions: list[str]
    options: list[CommuteComparisonOption]


class IndoorGuideSection(BaseModel):
    """Categorized indoor air quality guidance."""

    category: Literal["ventilation", "air_purification", "household_practices", "indoor_plants"]
    title: str
    summary: str
    budget_tier: Literal["zero_cost", "low_cost", "equipment"]
    action_steps: list[str]
    evidence_and_limitations: str


class IndoorAirGuideResponse(BaseModel):
    """Personalized indoor air quality guide adapted to outdoor pollution & purifier ownership."""

    city: str
    outdoor_pm2_5: float | None = None
    outdoor_us_aqi: int | None = None
    recommended_ventilation_window: str
    purifier_schedule_advice: str
    cadr_guidance: str
    sections: list[IndoorGuideSection]


class PlannerRequest(BaseModel):
    """Request payload for Daily Action Plan or Indoor Air Guide."""

    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    city: str = Field(..., min_length=1, max_length=100)
    state: str = Field(default="", max_length=100)
    profile: HouseholdProfile
    air_quality_override: AirQualitySnapshot | None = None
