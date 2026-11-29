"""Curated Indian cities, evaluator sample scenarios, and locality geocoding."""

from __future__ import annotations

import json
import logging
from functools import lru_cache
from pathlib import Path

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.core.config import Settings, get_settings
from app.schemas.location import CityPreset, LocationInfo, LocationSearchResponse
from app.schemas.profile import EvaluatorScenario

logger = logging.getLogger(__name__)

_DATA_DIR = Path(__file__).resolve().parents[3] / "frontend" / "src" / "data"


@lru_cache(maxsize=1)
def get_curated_cities() -> list[CityPreset]:
    """Load validated curated Indian city presets from the canonical dataset."""
    raw = json.loads((_DATA_DIR / "indianCities.json").read_text(encoding="utf-8"))
    return [CityPreset.model_validate(item) for item in raw]


@lru_cache(maxsize=1)
def get_evaluator_scenarios() -> list[EvaluatorScenario]:
    """Load validated one-click evaluator scenarios from the canonical dataset."""
    raw = json.loads((_DATA_DIR / "evaluatorScenarios.json").read_text(encoding="utf-8"))
    return [EvaluatorScenario.model_validate(item) for item in raw]


class _GeocodingResultItem(BaseModel):
    name: str
    latitude: float
    longitude: float
    country: str = "India"
    admin1: str = ""
    admin2: str = ""
    timezone: str = "Asia/Kolkata"


class _GeocodingResponse(BaseModel):
    results: list[_GeocodingResultItem] = Field(default_factory=list)


async def search_indian_localities(
    query: str,
    *,
    settings: Settings | None = None,
    http_client: httpx.AsyncClient | None = None,
) -> LocationSearchResponse:
    """Search Indian cities and localities via Open-Meteo Geocoding API."""
    cfg = settings or get_settings()
    cleaned = query.strip()
    if len(cleaned) < 2:
        return LocationSearchResponse(query=cleaned, results=[], provider="Open-Meteo Geocoding API")

    lowered = cleaned.lower()
    preset_matches: list[LocationInfo] = [
        LocationInfo(
            name=c.name,
            city=c.city,
            state=c.state,
            country=c.country,
            latitude=c.latitude,
            longitude=c.longitude,
            timezone=c.timezone,
            source="preset",
        )
        for c in get_curated_cities()
        if lowered in c.city.lower() or lowered in c.name.lower()
    ]

    params = {
        "name": cleaned,
        "count": 8,
        "language": "en",
        "format": "json",
        "countryCode": "IN",
    }

    geocoded: list[LocationInfo] = []
    try:
        if http_client is not None:
            resp = await http_client.get(cfg.open_meteo_geocoding_url, params=params)
        else:
            transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0") if cfg.force_ipv4 else None
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(cfg.env_api_timeout_seconds),
                transport=transport,
            ) as client:
                resp = await client.get(cfg.open_meteo_geocoding_url, params=params)

        if resp.status_code == 200:
            parsed = _GeocodingResponse.model_validate(resp.json())
            for item in parsed.results:
                city_label = item.admin2 or item.name
                display_parts = list(dict.fromkeys(p for p in (item.name, item.admin2, item.admin1) if p))
                geocoded.append(
                    LocationInfo(
                        name=", ".join(display_parts),
                        city=city_label,
                        state=item.admin1,
                        country=item.country,
                        latitude=item.latitude,
                        longitude=item.longitude,
                        timezone=item.timezone or "Asia/Kolkata",
                        source="geocoding",
                    )
                )
    except (httpx.HTTPError, ValueError, ValidationError) as exc:
        logger.warning("Geocoding lookup failed for '%s': %s", cleaned, type(exc).__name__)

    combined: list[LocationInfo] = list(geocoded)
    for preset in preset_matches:
        already_close = any(
            abs(g.latitude - preset.latitude) < 0.05 and abs(g.longitude - preset.longitude) < 0.05
            for g in combined
        )
        if not already_close:
            combined.append(preset)

    return LocationSearchResponse(
        query=cleaned,
        results=combined[:8],
        provider="Open-Meteo Geocoding API (India)",
    )
