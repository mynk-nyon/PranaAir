"""Tests for Open-Meteo response validation, missing pollutants, timeouts, and AQI standards."""

import httpx
import pytest

from app.core.config import Settings
from app.services.air_quality_provider import EnvironmentalDataError
from app.services.aqi_standards import build_pollutant_reading, classify_european_aqi, classify_us_aqi
from app.services.open_meteo_provider import OpenMeteoAirQualityProvider
from tests.conftest import build_open_meteo_sample_payload


@pytest.mark.asyncio
async def test_open_meteo_parses_live_schema_and_distinguishes_forecast(sample_location):
    payload = build_open_meteo_sample_payload(include_so2=False)

    async def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as client:
        provider = OpenMeteoAirQualityProvider(
            settings=Settings(app_env="test", env_cache_ttl_seconds=0),
            http_client=client,
        )
        snapshot = await provider.fetch_air_quality(sample_location)

    assert snapshot.primary_aqi.standard == "US EPA AQI"
    assert snapshot.primary_aqi.value == 245
    assert snapshot.primary_aqi.category == "Very Unhealthy"
    assert snapshot.secondary_aqi is not None
    assert snapshot.secondary_aqi.standard == "European AQI (EAQI)"

    # Missing SO2 must remain unavailable rather than fabricated
    so2 = next(p for p in snapshot.pollutants if p.code == "so2")
    assert so2.status == "unavailable"
    assert so2.value is None

    # Past/current vs forecast split
    past_pts = [p for p in snapshot.hourly_trend if not p.is_forecast]
    future_pts = [p for p in snapshot.hourly_trend if p.is_forecast]
    assert len(past_pts) == 3
    assert len(future_pts) == 8
    assert snapshot.cleanest_upcoming_window is not None
    assert "13:00–15:00" in snapshot.cleanest_upcoming_window


@pytest.mark.asyncio
async def test_open_meteo_timeout_raises_explicit_error(sample_location):
    async def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("upstream timed out")

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        provider = OpenMeteoAirQualityProvider(
            settings=Settings(app_env="test", env_cache_ttl_seconds=0),
            http_client=client,
        )
        with pytest.raises(EnvironmentalDataError) as exc_info:
            await provider.fetch_air_quality(sample_location)

    assert exc_info.value.status_code == 504
    assert exc_info.value.error_code == "upstream_timeout"


@pytest.mark.asyncio
async def test_open_meteo_rate_limit_and_malformed_payload(sample_location):
    async def rate_limited_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, json={"error": True})

    async with httpx.AsyncClient(transport=httpx.MockTransport(rate_limited_handler)) as client:
        provider = OpenMeteoAirQualityProvider(
            settings=Settings(app_env="test", env_cache_ttl_seconds=0),
            http_client=client,
        )
        with pytest.raises(EnvironmentalDataError) as exc_info:
            await provider.fetch_air_quality(sample_location)
        assert exc_info.value.status_code == 429

    async def malformed_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"unexpected": "shape"})

    async with httpx.AsyncClient(transport=httpx.MockTransport(malformed_handler)) as client:
        provider = OpenMeteoAirQualityProvider(
            settings=Settings(app_env="test", env_cache_ttl_seconds=0),
            http_client=client,
        )
        with pytest.raises(EnvironmentalDataError) as exc_info:
            await provider.fetch_air_quality(sample_location)
        assert exc_info.value.status_code == 502


def test_aqi_classification_and_pollutant_benchmarks():
    assert classify_us_aqi(35).severity_level == "good"
    assert classify_us_aqi(125).severity_level == "sensitive"
    assert classify_us_aqi(310).severity_level == "hazardous"
    assert classify_us_aqi(None).status == "unavailable"
    assert classify_european_aqi(55).category == "Moderate"

    pm25 = build_pollutant_reading("pm2_5", 75.0)
    assert pm25.unit == "μg/m³"
    assert pm25.exceeds_who_guideline is True
    assert pm25.exceeds_cpcb_standard is True
