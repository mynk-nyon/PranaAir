"""Air quality observation, forecast, and pollutant validation schemas."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.location import LocationInfo

SeverityLevel = Literal[
    "good",
    "moderate",
    "sensitive",
    "unhealthy",
    "very_unhealthy",
    "hazardous",
    "unknown",
]


class PollutantReading(BaseModel):
    """Single atmospheric pollutant concentration reading."""

    code: Literal["pm2_5", "pm10", "no2", "o3", "so2", "co"]
    name: str
    value: float | None = Field(default=None, ge=0.0)
    unit: str = "μg/m³"
    status: Literal["available", "unavailable"]
    who_24h_guideline: float | None = None
    cpcb_24h_standard: float | None = None
    exceeds_who_guideline: bool | None = None
    exceeds_cpcb_standard: bool | None = None


class AQIIndexReading(BaseModel):
    """Verified AQI index value with explicit standard and scale attribution."""

    standard: Literal["US EPA AQI", "European AQI (EAQI)"]
    scale_range: str
    value: int | None = Field(default=None, ge=0)
    category: str
    severity_level: SeverityLevel
    health_implication: str
    color_token: str
    status: Literal["available", "unavailable"]


class HourlyPoint(BaseModel):
    """Hourly pollutant and AQI reading clearly tagged as observation or forecast."""

    timestamp: str
    hour_label: str
    is_forecast: bool
    pm2_5: float | None = None
    pm10: float | None = None
    no2: float | None = None
    o3: float | None = None
    us_aqi: int | None = None
    european_aqi: int | None = None


class DailyForecastSummary(BaseModel):
    """Aggregated daily air quality outlook derived from hourly forecasts."""

    date: str
    day_label: str
    avg_pm2_5: float | None = None
    max_pm2_5: float | None = None
    min_pm2_5: float | None = None
    max_us_aqi: int | None = None
    best_window: str | None = None
    advisory: str


class SourceAttribution(BaseModel):
    """Environmental data provider attribution and freshness timestamps."""

    provider_name: str
    model_or_network: str
    observation_type: Literal["modelled_hourly_current", "station_observation"]
    fetched_at_utc: str
    observation_time_local: str
    timezone: str
    documentation_url: str


class AirQualitySnapshot(BaseModel):
    """Complete verified air quality snapshot returned to the frontend."""

    location: LocationInfo
    source: SourceAttribution
    primary_aqi: AQIIndexReading
    secondary_aqi: AQIIndexReading | None = None
    pollutants: list[PollutantReading]
    hourly_trend: list[HourlyPoint]
    daily_forecasts: list[DailyForecastSummary]
    cleanest_upcoming_window: str | None = None
    peak_pollution_window: str | None = None
    data_notes: list[str]
