"""Dependency injection helpers for FastAPI routes and tests."""

from functools import lru_cache

from app.ai.assistant_service import AssistantService
from app.core.config import get_settings
from app.core.security import SlidingWindowRateLimiter
from app.services.air_quality_provider import AirQualityProvider
from app.services.open_meteo_provider import OpenMeteoAirQualityProvider


@lru_cache(maxsize=1)
def get_air_quality_provider() -> AirQualityProvider:
    """Return shared AirQualityProvider instance."""
    return OpenMeteoAirQualityProvider(settings=get_settings())


@lru_cache(maxsize=1)
def get_assistant_service() -> AssistantService:
    """Return shared AssistantService instance."""
    return AssistantService(
        air_quality_provider=get_air_quality_provider(),
        settings=get_settings(),
    )


@lru_cache(maxsize=1)
def get_ai_rate_limiter() -> SlidingWindowRateLimiter:
    """Return shared rate limiter for AI endpoints."""
    settings = get_settings()
    return SlidingWindowRateLimiter(max_requests=settings.ai_rate_limit_per_minute, window_seconds=60)
