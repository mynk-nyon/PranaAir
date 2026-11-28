"""Open-Meteo Air Quality API provider with validation, caching, and strict integrity."""

from __future__ import annotations

import logging
import time
from collections import defaultdict
from datetime import datetime, timezone

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.core.config import Settings, get_settings
from app.schemas.air_quality import (
    AirQualitySnapshot,
    DailyForecastSummary,
    HourlyPoint,
    PollutantReading,
    SourceAttribution,
)
from app.schemas.location import LocationInfo
from app.services.air_quality_provider import AirQualityProvider, EnvironmentalDataError
from app.services.aqi_standards import (
    build_pollutant_reading,
    classify_european_aqi,
    classify_us_aqi,
)

logger = logging.getLogger(__name__)

_POLLUTANT_API_KEYS: tuple[tuple[str, str], ...] = (
    ("pm2_5", "pm2_5"),
    ("pm10", "pm10"),
    ("no2", "nitrogen_dioxide"),
    ("o3", "ozone"),
    ("so2", "sulphur_dioxide"),
    ("co", "carbon_monoxide"),
)


class _OpenMeteoCurrentBlock(BaseModel):
    time: str
    pm10: float | None = None
    pm2_5: float | None = None
    carbon_monoxide: float | None = None
    nitrogen_dioxide: float | None = None
    sulphur_dioxide: float | None = None
    ozone: float | None = None
    european_aqi: int | None = None
    us_aqi: int | None = None


class _OpenMeteoHourlyBlock(BaseModel):
    time: list[str] = Field(default_factory=list)
    pm10: list[float | None] = Field(default_factory=list)
    pm2_5: list[float | None] = Field(default_factory=list)
    carbon_monoxide: list[float | None] = Field(default_factory=list)
    nitrogen_dioxide: list[float | None] = Field(default_factory=list)
    sulphur_dioxide: list[float | None] = Field(default_factory=list)
    ozone: list[float | None] = Field(default_factory=list)
    european_aqi: list[int | None] = Field(default_factory=list)
    us_aqi: list[int | None] = Field(default_factory=list)


class _OpenMeteoPayload(BaseModel):
    latitude: float
    longitude: float
    timezone: str = "Asia/Kolkata"
    current: _OpenMeteoCurrentBlock
    current_units: dict[str, str] = Field(default_factory=dict)
    hourly: _OpenMeteoHourlyBlock = Field(default_factory=_OpenMeteoHourlyBlock)


def _safe_index(items: list, idx: int):
    return items[idx] if 0 <= idx < len(items) else None


def _format_hour_label(iso_timestamp: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_timestamp)
        return dt.strftime("%d %b %H:%M")
    except ValueError:
        return iso_timestamp[-5:]


def _format_clock_only(iso_timestamp: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_timestamp)
        return dt.strftime("%H:%M")
    except ValueError:
        return iso_timestamp[-5:]


def _find_window_summary(upcoming: list[HourlyPoint], *, find_lowest: bool) -> str | None:
    """Identify the cleanest or most polluted 3-hour window across the next 24 forecast hours."""
    candidates = [pt for pt in upcoming[:24] if pt.pm2_5 is not None]
    if len(candidates) < 3:
        return None

    best_score: float | None = None
    best_slice: list[HourlyPoint] | None = None

    for idx in range(len(candidates) - 2):
        window = candidates[idx : idx + 3]
        avg_pm25 = sum(p.pm2_5 or 0.0 for p in window) / 3.0
        if best_score is None or (find_lowest and avg_pm25 < best_score) or (not find_lowest and avg_pm25 > best_score):
            best_score = avg_pm25
            best_slice = window

    if not best_slice or best_score is None:
        return None
    start_t = _format_clock_only(best_slice[0].timestamp)
    end_t = _format_clock_only(best_slice[-1].timestamp)
    return f"{start_t}–{end_t} (forecast avg PM2.5 ≈ {best_score:.1f} μg/m³)"


def _summarize_daily_forecasts(hourly_points: list[HourlyPoint]) -> list[DailyForecastSummary]:
    """Aggregate forecast hours by calendar date with cleanest 3h window and advisory."""
    grouped: dict[str, list[HourlyPoint]] = defaultdict(list)
    for point in hourly_points:
        if point.is_forecast and "T" in point.timestamp:
            grouped[point.timestamp.split("T")[0]].append(point)

    summaries: list[DailyForecastSummary] = []
    for date_str in sorted(grouped.keys())[:3]:
        pts = grouped[date_str]
        pm25_vals = [p.pm2_5 for p in pts if p.pm2_5 is not None]
        aqi_vals = [p.us_aqi for p in pts if p.us_aqi is not None]
        avg_pm = round(sum(pm25_vals) / len(pm25_vals), 1) if pm25_vals else None
        max_pm = round(max(pm25_vals), 1) if pm25_vals else None
        min_pm = round(min(pm25_vals), 1) if pm25_vals else None
        max_aqi = max(aqi_vals) if aqi_vals else None
        best_window = _find_window_summary(pts, find_lowest=True)

        if max_aqi is None:
            advisory = "Forecast AQI unavailable for this day; check hourly PM2.5 readings."
        elif max_aqi <= 100:
            advisory = "Generally manageable air quality; outdoor routines viable during cleanest window."
        elif max_aqi <= 150:
            advisory = "Sensitive groups should schedule outdoor errands inside the cleanest midday window."
        elif max_aqi <= 200:
            advisory = "Unhealthy peak hours expected; shift workouts indoors and prefer enclosed transit."
        else:
            advisory = "Severe smog forecast; minimize outdoor exposure, use N95 masks, and run indoor filtration."

        try:
            day_label = datetime.fromisoformat(date_str).strftime("%a, %d %b")
        except ValueError:
            day_label = date_str

        summaries.append(
            DailyForecastSummary(
                date=date_str,
                day_label=day_label,
                avg_pm2_5=avg_pm,
                max_pm2_5=max_pm,
                min_pm2_5=min_pm,
                max_us_aqi=max_aqi,
                best_window=best_window,
                advisory=advisory,
            )
        )
    return summaries


class OpenMeteoAirQualityProvider(AirQualityProvider):
    """Live Open-Meteo Air Quality API client with TTL cache and zero mock fallback."""

    def __init__(
        self,
        settings: Settings | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings or get_settings()
        self._external_client = http_client
        self._cache: dict[str, tuple[float, AirQualitySnapshot]] = {}

    @property
    def provider_name(self) -> str:
        return "Open-Meteo Air Quality API"

    def _build_client(self) -> httpx.AsyncClient:
        transport = (
            httpx.AsyncHTTPTransport(local_address="0.0.0.0")
            if self._settings.force_ipv4
            else None
        )
        return httpx.AsyncClient(
            timeout=httpx.Timeout(self._settings.env_api_timeout_seconds),
            transport=transport,
        )

    async def fetch_air_quality(self, location: LocationInfo) -> AirQualitySnapshot:
        cache_key = f"{round(location.latitude, 3)}:{round(location.longitude, 3)}:{location.timezone}"
        ttl = self._settings.env_cache_ttl_seconds
        if ttl > 0 and cache_key in self._cache:
            cached_at, snapshot = self._cache[cache_key]
            if time.monotonic() - cached_at < ttl:
                return snapshot.model_copy(update={"location": location})

        params = {
            "latitude": f"{location.latitude:.4f}",
            "longitude": f"{location.longitude:.4f}",
            "current": "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi",
            "hourly": "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi",
            "timezone": location.timezone or "Asia/Kolkata",
            "forecast_days": 3,
            "past_days": 1,
        }

        try:
            if self._external_client is not None:
                response = await self._external_client.get(self._settings.open_meteo_aq_url, params=params)
            else:
                async with self._build_client() as client:
                    response = await client.get(self._settings.open_meteo_aq_url, params=params)
        except httpx.TimeoutException as exc:
            logger.warning("Open-Meteo request timed out for %s", location.city)
            raise EnvironmentalDataError(
                "Environmental data provider timed out while retrieving live air quality readings.",
                status_code=504,
                error_code="upstream_timeout",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("Open-Meteo HTTP transport failure: %s", type(exc).__name__)
            raise EnvironmentalDataError(
                "Unable to reach the live environmental data service. Please retry shortly.",
                status_code=502,
                error_code="upstream_connection_error",
            ) from exc

        if response.status_code == 429:
            raise EnvironmentalDataError(
                "Environmental data provider rate limit reached. Please wait a moment and retry.",
                status_code=429,
                error_code="upstream_rate_limited",
            )
        if response.status_code >= 400:
            raise EnvironmentalDataError(
                f"Environmental data provider returned HTTP {response.status_code}.",
                status_code=502,
                error_code="upstream_http_error",
            )

        try:
            payload = _OpenMeteoPayload.model_validate(response.json())
        except (ValueError, ValidationError) as exc:
            logger.error("Open-Meteo payload validation failed: %s", exc)
            raise EnvironmentalDataError(
                "Received malformed data from the environmental provider.",
                status_code=502,
                error_code="upstream_validation_error",
            ) from exc

        snapshot = self._transform_payload(payload, location)
        if ttl > 0:
            self._cache[cache_key] = (time.monotonic(), snapshot)
        return snapshot

    def _transform_payload(self, payload: _OpenMeteoPayload, location: LocationInfo) -> AirQualitySnapshot:
        current = payload.current
        units = payload.current_units

        pollutants: list[PollutantReading] = []
        for internal_code, api_field in _POLLUTANT_API_KEYS:
            raw_value = getattr(current, api_field)
            unit = units.get(api_field, "μg/m³")
            pollutants.append(build_pollutant_reading(internal_code, raw_value, unit=unit))

        us_aqi_reading = classify_us_aqi(current.us_aqi)
        eaqi_reading = classify_european_aqi(current.european_aqi)
        primary_aqi = us_aqi_reading if us_aqi_reading.status == "available" else eaqi_reading
        secondary_aqi = eaqi_reading if primary_aqi.standard == "US EPA AQI" else None

        hourly = payload.hourly
        hourly_points: list[HourlyPoint] = []
        current_time_str = current.time
        for idx, ts in enumerate(hourly.time):
            is_forecast = ts > current_time_str
            hourly_points.append(
                HourlyPoint(
                    timestamp=ts,
                    hour_label=_format_hour_label(ts),
                    is_forecast=is_forecast,
                    pm2_5=_safe_index(hourly.pm2_5, idx),
                    pm10=_safe_index(hourly.pm10, idx),
                    no2=_safe_index(hourly.nitrogen_dioxide, idx),
                    o3=_safe_index(hourly.ozone, idx),
                    us_aqi=_safe_index(hourly.us_aqi, idx),
                    european_aqi=_safe_index(hourly.european_aqi, idx),
                )
            )

        # Keep recent 12 observed/past hours + next 36 forecast hours for crisp charts
        past_or_current = [p for p in hourly_points if not p.is_forecast][-12:]
        upcoming = [p for p in hourly_points if p.is_forecast][:36]
        trend_slice = past_or_current + upcoming

        cleanest_window = _find_window_summary(upcoming, find_lowest=True)
        peak_window = _find_window_summary(upcoming, find_lowest=False)
        daily_forecasts = _summarize_daily_forecasts(hourly_points)

        fetched_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

        data_notes = [
            "Current and hourly values come from Open-Meteo's regional/CAMS atmospheric model (not a street-level regulatory monitor).",
            "Pollutant concentrations (μg/m³) are reported separately from AQI indices (US EPA AQI 0–500 and European EAQI).",
            "Timestamps <= current observation time reflect past/current model hours; future timestamps are explicitly marked as forecasts.",
        ]

        return AirQualitySnapshot(
            location=location,
            source=SourceAttribution(
                provider_name=self.provider_name,
                model_or_network="CAMS Global & Regional Atmospheric Composition Model",
                observation_type="modelled_hourly_current",
                fetched_at_utc=fetched_at,
                observation_time_local=current.time,
                timezone=payload.timezone,
                documentation_url="https://open-meteo.com/en/docs/air-quality-api",
            ),
            primary_aqi=primary_aqi,
            secondary_aqi=secondary_aqi,
            pollutants=pollutants,
            hourly_trend=trend_slice,
            daily_forecasts=daily_forecasts,
            cleanest_upcoming_window=cleanest_window,
            peak_pollution_window=peak_window,
            data_notes=data_notes,
        )
