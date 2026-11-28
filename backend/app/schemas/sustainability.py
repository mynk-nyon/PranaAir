"""Schemas for deterministic Sustainability & Impact Tracker."""

from pydantic import BaseModel, Field


class SustainabilityInput(BaseModel):
    """Weekly household & commute sustainability actions."""

    solo_car_trips_replaced_with_metro_per_week: int = Field(default=4, ge=0, le=40)
    solo_two_wheeler_trips_replaced_per_week: int = Field(default=2, ge=0, le=40)
    errands_combined_per_week: int = Field(default=2, ge=0, le=30)
    short_trips_walked_or_cycled_per_week: int = Field(default=3, ge=0, le=40)
    average_trip_distance_km: float = Field(default=10.0, ge=0.5, le=100.0)
    short_errand_distance_km: float = Field(default=2.5, ge=0.2, le=20.0)
    reduced_incense_or_biomass_hours_per_week: float = Field(default=5.0, ge=0.0, le=70.0)
    smart_purifier_eco_hours_per_week: float = Field(default=14.0, ge=0.0, le=168.0)


class CalculationAssumption(BaseModel):
    """Transparent calculation parameter and citation."""

    parameter: str
    value: str
    source_note: str


class SustainabilityMetrics(BaseModel):
    """Deterministic calculation outputs (never altered by AI)."""

    weekly_co2_avoided_kg: float
    monthly_co2_avoided_kg: float
    annual_co2_avoided_kg: float
    weekly_fuel_saved_liters: float
    monthly_fuel_saved_liters: float
    weekly_trips_avoided: int
    sustainable_actions_adopted: int
    estimated_monthly_fuel_cost_saved_inr: float
    impact_breakdown: dict[str, float]
    assumptions: list[CalculationAssumption]
    methodology_note: str
