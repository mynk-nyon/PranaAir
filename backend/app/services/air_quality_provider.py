"""Abstract environmental data provider interface and explicit errors."""

from abc import ABC, abstractmethod

from app.schemas.air_quality import AirQualitySnapshot
from app.schemas.location import LocationInfo


class EnvironmentalDataError(Exception):
    """Raised when live environmental data cannot be retrieved or validated."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int = 502,
        error_code: str = "upstream_unavailable",
        retryable: bool = True,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
        self.retryable = retryable


class AirQualityProvider(ABC):
    """Provider abstraction layer for live air quality and forecast services."""

    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Human-readable provider attribution."""

    @abstractmethod
    async def fetch_air_quality(self, location: LocationInfo) -> AirQualitySnapshot:
        """Fetch verified current conditions and hourly forecast for a location."""
