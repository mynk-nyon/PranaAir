"""Shared pytest fixtures for PranaAir backend tests."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure backend package is importable regardless of pytest invocation path
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.api.dependencies import get_ai_rate_limiter, get_air_quality_provider, get_assistant_service  # noqa: E402
from app.core.config import Settings  # noqa: E402
from app.core.security import SlidingWindowRateLimiter  # noqa: E402
from app.main import create_app  # noqa: E402
from app.schemas.air_quality import AirQualitySnapshot  # noqa: E402
from app.schemas.location import LocationInfo  # noqa: E402
from app.services.air_quality_provider import AirQualityProvider  # noqa: E402
from app.services.open_meteo_provider import OpenMeteoAirQualityProvider  # noqa: E402


def build_open_meteo_sample_payload(*, include_so2: bool = True) -> dict:
    """Construct an Open-Meteo schema-compliant payload for deterministic unit tests."""
    times = [
        "2026-11-28T22:00",
        "2026-11-28T23:00",
        "2026-11-29T00:00",
        "2026-11-29T01:00",
        "2026-11-29T02:00",
        "2026-11-29T13:00",
        "2026-11-29T14:00",
        "2026-11-29T15:00",
        "2026-11-29T20:00",
        "2026-11-29T21:00",
        "2026-11-29T22:00",
    ]
    pm25_series = [180.0, 190.0, 195.0, 210.0, 205.0, 95.0, 88.0, 92.0, 230.0, 245.0, 240.0]
    pm10_series = [220.0, 230.0, 240.0, 250.0, 245.0, 130.0, 120.0, 125.0, 280.0, 295.0, 290.0]
    us_aqi_series = [230, 240, 245, 260, 255, 171, 168, 170, 280, 295, 290]

    return {
        "latitude": 28.6,
        "longitude": 77.2,
        "timezone": "Asia/Kolkata",
        "current_units": {
            "pm2_5": "μg/m³",
            "pm10": "μg/m³",
            "nitrogen_dioxide": "μg/m³",
            "ozone": "μg/m³",
            "sulphur_dioxide": "μg/m³",
            "carbon_monoxide": "μg/m³",
        },
        "current": {
            "time": "2026-11-29T00:00",
            "pm2_5": 195.0,
            "pm10": 240.0,
            "nitrogen_dioxide": 68.4,
            "ozone": 24.0,
            "sulphur_dioxide": 18.2 if include_so2 else None,
            "carbon_monoxide": 3100.0,
            "european_aqi": 118,
            "us_aqi": 245,
        },
        "hourly": {
            "time": times,
            "pm2_5": pm25_series,
            "pm10": pm10_series,
            "nitrogen_dioxide": [50.0] * len(times),
            "ozone": [30.0] * len(times),
            "sulphur_dioxide": [15.0] * len(times),
            "carbon_monoxide": [2500.0] * len(times),
            "european_aqi": [95] * len(times),
            "us_aqi": us_aqi_series,
        },
    }


class StubAirQualityProvider(AirQualityProvider):
    """In-memory AirQualityProvider stub for isolated API route tests."""

    def __init__(self, snapshot: AirQualitySnapshot) -> None:
        self._snapshot = snapshot

    @property
    def provider_name(self) -> str:
        return "Open-Meteo Air Quality API (Stub)"

    async def fetch_air_quality(self, location: LocationInfo) -> AirQualitySnapshot:
        return self._snapshot.model_copy(update={"location": location})


@pytest.fixture
def sample_location() -> LocationInfo:
    return LocationInfo(
        name="New Delhi (Connaught Place)",
        city="Delhi",
        state="Delhi NCR",
        country="India",
        latitude=28.6139,
        longitude=77.2090,
        timezone="Asia/Kolkata",
        source="preset",
    )


@pytest.fixture
def sample_snapshot(sample_location: LocationInfo) -> AirQualitySnapshot:
    provider = OpenMeteoAirQualityProvider(settings=Settings(app_env="test", env_cache_ttl_seconds=0))
    from app.services.open_meteo_provider import _OpenMeteoPayload

    parsed = _OpenMeteoPayload.model_validate(build_open_meteo_sample_payload())
    return provider._transform_payload(parsed, sample_location)


@pytest.fixture
def test_client(sample_snapshot: AirQualitySnapshot) -> TestClient:
    app = create_app()
    stub_provider = StubAirQualityProvider(sample_snapshot)
    from app.ai.assistant_service import AssistantService

    stub_assistant = AssistantService(
        air_quality_provider=stub_provider,
        settings=Settings(app_env="test", gemini_api_key=None),
    )
    test_limiter = SlidingWindowRateLimiter(max_requests=3, window_seconds=60)
    app.dependency_overrides[get_air_quality_provider] = lambda: stub_provider
    app.dependency_overrides[get_assistant_service] = lambda: stub_assistant
    app.dependency_overrides[get_ai_rate_limiter] = lambda: test_limiter
    return TestClient(app)
