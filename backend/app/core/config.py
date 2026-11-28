"""Application configuration validated via Pydantic Settings."""

from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Server-side configuration for PranaAir backend.

    All secrets (such as ``GEMINI_API_KEY``) remain strictly server-side
    and are wrapped in ``SecretStr`` to prevent accidental log exposure.
    """

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "PranaAir Environmental Intelligence API"
    app_version: str = "1.0.0"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    log_level: str = "INFO"

    # Server-side GenAI configuration
    gemini_api_key: SecretStr | None = Field(default=None)
    gemini_model: str = Field(default="gemini-2.5-flash")
    ai_request_timeout_seconds: float = Field(default=15.0, ge=2.0, le=60.0)
    ai_rate_limit_per_minute: int = Field(default=20, ge=1, le=300)

    # Environmental data provider configuration
    open_meteo_aq_url: str = "https://air-quality-api.open-meteo.com/v1/air-quality"
    open_meteo_geocoding_url: str = "https://geocoding-api.open-meteo.com/v1/search"
    env_api_timeout_seconds: float = Field(default=10.0, ge=2.0, le=30.0)
    env_cache_ttl_seconds: int = Field(default=600, ge=0, le=3600)
    force_ipv4: bool = True

    # Optional secondary provider key (never exposed)
    waqi_api_token: SecretStr | None = Field(default=None)

    # CORS configuration
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @field_validator("gemini_api_key", "waqi_api_token", mode="before")
    @classmethod
    def _empty_string_to_none(cls, value: str | SecretStr | None) -> str | SecretStr | None:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def gemini_configured(self) -> bool:
        """Return True if a non-empty Gemini API key is configured."""
        return self.gemini_api_key is not None and bool(self.gemini_api_key.get_secret_value().strip())


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
