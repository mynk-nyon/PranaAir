"""Curated Indian cities, evaluator sample scenarios, and locality geocoding."""

from __future__ import annotations

import logging

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.core.config import Settings, get_settings
from app.schemas.location import CityPreset, LocationInfo, LocationSearchResponse
from app.schemas.profile import EvaluatorScenario, HouseholdProfile

logger = logging.getLogger(__name__)

CURATED_INDIAN_CITIES: list[CityPreset] = [
    CityPreset(
        id="delhi",
        name="New Delhi (Connaught Place)",
        city="Delhi",
        state="Delhi NCR",
        country="India",
        latitude=28.6139,
        longitude=77.2090,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Indo-Gangetic Plain winter inversion hotspot",
        population_context="NCR metro commuters & households",
    ),
    CityPreset(
        id="lucknow",
        name="Lucknow (Hazratganj)",
        city="Lucknow",
        state="Uttar Pradesh",
        country="India",
        latitude=26.8467,
        longitude=80.9462,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Central UP winter haze & biomass/traffic corridor",
        population_context="Multi-generational families & schools",
    ),
    CityPreset(
        id="mumbai",
        name="Mumbai (Bandra–Kurla)",
        city="Mumbai",
        state="Maharashtra",
        country="India",
        latitude=19.0760,
        longitude=72.8777,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Coastal humidity + construction dust & arterial traffic",
        population_context="Coastal commuters & senior citizens",
    ),
    CityPreset(
        id="bengaluru",
        name="Bengaluru (MG Road)",
        city="Bengaluru",
        state="Karnataka",
        country="India",
        latitude=12.9716,
        longitude=77.5946,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="High-altitude plateau with peak-hour corridor NO₂/PM",
        population_context="Tech-corridor metro & bus commuters",
    ),
    CityPreset(
        id="hyderabad",
        name="Hyderabad (Banjara Hills)",
        city="Hyderabad",
        state="Telangana",
        country="India",
        latitude=17.3850,
        longitude=78.4867,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Deccan plateau winter mornings with dust/vehicular spikes",
        population_context="Active professionals & students",
    ),
    CityPreset(
        id="kolkata",
        name="Kolkata (Park Street)",
        city="Kolkata",
        state="West Bengal",
        country="India",
        latitude=22.5726,
        longitude=88.3639,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Lower Gangetic delta winter stagnation",
        population_context="Dense urban neighbourhoods",
    ),
    CityPreset(
        id="chennai",
        name="Chennai (T. Nagar)",
        city="Chennai",
        state="Tamil Nadu",
        country="India",
        latitude=13.0827,
        longitude=80.2707,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Sea breeze dispersion with localized industrial/road pockets",
        population_context="Coastal households & commuters",
    ),
    CityPreset(
        id="pune",
        name="Pune (Shivajinagar)",
        city="Pune",
        state="Maharashtra",
        country="India",
        latitude=18.5204,
        longitude=73.8567,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Valley topography trapping cool winter morning emissions",
        population_context="Students & two-wheeler commuters",
    ),
    CityPreset(
        id="ahmedabad",
        name="Ahmedabad (Navrangpura)",
        city="Ahmedabad",
        state="Gujarat",
        country="India",
        latitude=23.0225,
        longitude=72.5714,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Semi-arid coarse dust (PM10) and industrial corridor",
        population_context="Urban households & commuters",
    ),
    CityPreset(
        id="jaipur",
        name="Jaipur (MI Road)",
        city="Jaipur",
        state="Rajasthan",
        country="India",
        latitude=26.9124,
        longitude=75.7873,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Arid dust + winter evening temperature inversion",
        population_context="Families & outdoor workers",
    ),
    CityPreset(
        id="patna",
        name="Patna (Boring Road)",
        city="Patna",
        state="Bihar",
        country="India",
        latitude=25.5941,
        longitude=85.1376,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Middle Gangetic basin severe winter PM2.5 accumulation",
        population_context="Households & students",
    ),
    CityPreset(
        id="chandigarh",
        name="Chandigarh (Sector 17)",
        city="Chandigarh",
        state="Chandigarh",
        country="India",
        latitude=30.7333,
        longitude=76.7794,
        timezone="Asia/Kolkata",
        source="preset",
        region_note="Foothill winter haze and regional agricultural smoke",
        population_context="Families & cyclists",
    ),
]

EVALUATOR_SCENARIOS: list[EvaluatorScenario] = [
    EvaluatorScenario(
        id="working-parent-delhi",
        title="Working Parent – Delhi NCR",
        subtitle="School drop-off + office metro commute during severe winter smog",
        highlight_pillar="Indoor Air + School/Commute Protection",
        location=LocationInfo(
            name="Dwarka / Central Delhi NCR",
            city="Delhi",
            state="Delhi NCR",
            country="India",
            latitude=28.6139,
            longitude=77.2090,
            timezone="Asia/Kolkata",
            source="preset",
        ),
        profile=HouseholdProfile(
            profile_type="working_parent",
            commute_method="solo_car",
            work_schedule="08:30 - 18:00",
            outdoor_frequency="moderate",
            has_air_purifier=True,
            household_size=4,
            commute_distance_km_one_way=16.0,
            budget_preference="balanced",
            notes="Two school-going children; evaluates car-to-metro shift and purifier schedule.",
        ),
    ),
    EvaluatorScenario(
        id="senior-citizen-mumbai",
        title="Senior Citizen – Mumbai",
        subtitle="Morning walk timing and respiratory-safe indoor routines",
        highlight_pillar="Exposure Timing + Low-Cost Indoor Optimization",
        location=LocationInfo(
            name="Bandra West, Mumbai",
            city="Mumbai",
            state="Maharashtra",
            country="India",
            latitude=19.0596,
            longitude=72.8295,
            timezone="Asia/Kolkata",
            source="preset",
        ),
        profile=HouseholdProfile(
            profile_type="senior_citizen",
            commute_method="remote_hybrid",
            work_schedule="07:00 - 21:00 (Home routine)",
            outdoor_frequency="daily_active",
            has_air_purifier=False,
            household_size=2,
            commute_distance_km_one_way=3.0,
            budget_preference="low_cost",
            notes="Prefers morning walks; avoids peak dust and evening traffic.",
        ),
    ),
    EvaluatorScenario(
        id="daily-commuter-bengaluru",
        title="Daily Commuter – Bengaluru",
        subtitle="Evaluating Metro vs solo vehicle along Outer Ring / MG Road",
        highlight_pillar="Smart Commute + Carbon & Fuel Savings",
        location=LocationInfo(
            name="Indiranagar, Bengaluru",
            city="Bengaluru",
            state="Karnataka",
            country="India",
            latitude=12.9743,
            longitude=77.6404,
            timezone="Asia/Kolkata",
            source="preset",
        ),
        profile=HouseholdProfile(
            profile_type="daily_commuter",
            commute_method="solo_two_wheeler",
            work_schedule="09:30 - 19:00",
            outdoor_frequency="moderate",
            has_air_purifier=False,
            household_size=2,
            commute_distance_km_one_way=14.0,
            budget_preference="balanced",
            notes="Considering Namma Metro + last-mile walk instead of solo two-wheeler.",
        ),
    ),
    EvaluatorScenario(
        id="outdoor-athlete-hyderabad",
        title="Outdoor Athlete – Hyderabad",
        subtitle="Selecting safest training windows & high-ventilation dose limits",
        highlight_pillar="Pollution-Aware Activity Scheduling",
        location=LocationInfo(
            name="Jubilee Hills / KBR Park, Hyderabad",
            city="Hyderabad",
            state="Telangana",
            country="India",
            latitude=17.4239,
            longitude=78.4138,
            timezone="Asia/Kolkata",
            source="preset",
        ),
        profile=HouseholdProfile(
            profile_type="outdoor_athlete",
            commute_method="walk_cycle",
            work_schedule="06:00 - 08:00 Training & 10:00 - 18:30 Work",
            outdoor_frequency="daily_active",
            has_air_purifier=True,
            household_size=1,
            commute_distance_km_one_way=6.0,
            budget_preference="comprehensive",
            notes="Runs 10 km 5 days/week; needs safe PM2.5 threshold guidance.",
        ),
    ),
    EvaluatorScenario(
        id="family-household-lucknow",
        title="Family Household – Lucknow",
        subtitle="Multi-generational home ventilation, kitchen exhaust & errand trips",
        highlight_pillar="Indoor Air Practices + Trip Combining",
        location=LocationInfo(
            name="Gomti Nagar, Lucknow",
            city="Lucknow",
            state="Uttar Pradesh",
            country="India",
            latitude=26.8500,
            longitude=81.0000,
            timezone="Asia/Kolkata",
            source="preset",
        ),
        profile=HouseholdProfile(
            profile_type="family_young_children",
            commute_method="public_bus",
            work_schedule="08:00 - 17:30",
            outdoor_frequency="moderate",
            has_air_purifier=False,
            household_size=5,
            commute_distance_km_one_way=9.0,
            budget_preference="low_cost",
            notes="Joint family with toddler and elderly grandparents; budget-conscious indoor steps.",
        ),
    ),
]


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


def get_curated_cities() -> list[CityPreset]:
    """Return curated Indian cities."""
    return CURATED_INDIAN_CITIES


def get_evaluator_scenarios() -> list[EvaluatorScenario]:
    """Return one-click evaluator scenarios."""
    return EVALUATOR_SCENARIOS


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

    # Pre-match curated cities for instant responsiveness if query matches city names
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
        for c in CURATED_INDIAN_CITIES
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
                display_parts = [p for p in [item.name, item.admin2, item.admin1] if p]
                dedup_parts: list[str] = []
                for part in display_parts:
                    if part not in dedup_parts:
                        dedup_parts.append(part)
                geocoded.append(
                    LocationInfo(
                        name=", ".join(dedup_parts),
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

    # Merge presets first only if geocoding had none, otherwise deduplicate nearby coordinates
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
