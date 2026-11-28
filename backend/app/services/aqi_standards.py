"""Verified AQI scale classification and pollutant benchmark helpers.

Never conflates raw pollutant concentrations (μg/m³) with AQI indices.
Explicitly identifies the AQI standard (US EPA AQI or European AQI) and
compares raw concentrations against WHO 2021 Guidelines and India CPCB NAAQS.
"""

from app.schemas.air_quality import AQIIndexReading, PollutantReading, SeverityLevel

# WHO 2021 24-hour (or 8-hour for O3/CO) guideline values in μg/m³
# India CPCB NAAQS 24-hour (or 8-hour for O3/CO) reference limits in μg/m³
_POLLUTANT_METADATA: dict[str, dict[str, float | str | None]] = {
    "pm2_5": {
        "name": "Fine Particulate Matter (PM2.5)",
        "who": 15.0,
        "cpcb": 60.0,
    },
    "pm10": {
        "name": "Coarse Particulate Matter (PM10)",
        "who": 45.0,
        "cpcb": 100.0,
    },
    "no2": {
        "name": "Nitrogen Dioxide (NO₂)",
        "who": 25.0,
        "cpcb": 80.0,
    },
    "o3": {
        "name": "Ground-Level Ozone (O₃)",
        "who": 100.0,  # 8-hour peak season reference
        "cpcb": 100.0,  # 8-hour standard
    },
    "so2": {
        "name": "Sulphur Dioxide (SO₂)",
        "who": 40.0,
        "cpcb": 80.0,
    },
    "co": {
        "name": "Carbon Monoxide (CO)",
        "who": 4000.0,  # 24-hour WHO guideline (4 mg/m³ = 4000 μg/m³)
        "cpcb": 2000.0,  # 8-hour CPCB standard (2 mg/m³ = 2000 μg/m³)
    },
}

_US_AQI_BANDS: tuple[tuple[int, str, SeverityLevel, str, str], ...] = (
    (
        50,
        "Good",
        "good",
        "Minimal risk for most individuals; normal outdoor activity and cross-ventilation are appropriate.",
        "emerald",
    ),
    (
        100,
        "Moderate",
        "moderate",
        "Acceptable air quality; unusually sensitive individuals should watch for mild respiratory irritation.",
        "teal",
    ),
    (
        150,
        "Unhealthy for Sensitive Groups",
        "sensitive",
        "Children, senior citizens, and people with asthma or heart conditions should shorten vigorous outdoor exertion.",
        "amber",
    ),
    (
        200,
        "Unhealthy",
        "unhealthy",
        "Everyone may experience respiratory discomfort; shift strenuous workouts indoors and prefer enclosed transit.",
        "orange",
    ),
    (
        300,
        "Very Unhealthy",
        "very_unhealthy",
        "Health alert: elevated respiratory and cardiovascular risk across all groups; use N95 protection outdoors and run HEPA filtration indoors.",
        "rose",
    ),
    (
        500,
        "Hazardous",
        "hazardous",
        "Severe air pollution emergency: avoid non-essential outdoor exposure, seal drafts, and run continuous indoor air purification.",
        "purple",
    ),
)

_EAQI_BANDS: tuple[tuple[int, str, SeverityLevel, str, str], ...] = (
    (20, "Good", "good", "Low background pollution under the European Air Quality Index.", "emerald"),
    (40, "Fair", "moderate", "Generally acceptable air quality; low risk for the general public.", "teal"),
    (60, "Moderate", "sensitive", "Moderate pollution; sensitive groups should monitor prolonged outdoor exertion.", "amber"),
    (80, "Poor", "unhealthy", "Poor air quality; reduce prolonged outdoor exertion and limit road-corridor exposure.", "orange"),
    (100, "Very Poor", "very_unhealthy", "Very poor air quality; keep outdoor exertion minimal and prioritize clean indoor air.", "rose"),
    (500, "Extremely Poor", "hazardous", "Extremely poor air quality; stay indoors with filtration where possible and wear a tight-fitting N95 outdoors.", "purple"),
)


def classify_us_aqi(value: int | None) -> AQIIndexReading:
    """Classify a numeric US EPA AQI reading (0–500 scale)."""
    if value is None:
        return AQIIndexReading(
            standard="US EPA AQI",
            scale_range="0–500",
            value=None,
            category="Unavailable",
            severity_level="unknown",
            health_implication="US EPA AQI was not returned by the upstream provider for this timestamp.",
            color_token="slate",
            status="unavailable",
        )

    for upper, category, severity, implication, color in _US_AQI_BANDS:
        if value <= upper:
            return AQIIndexReading(
                standard="US EPA AQI",
                scale_range="0–500",
                value=value,
                category=category,
                severity_level=severity,
                health_implication=implication,
                color_token=color,
                status="available",
            )

    return AQIIndexReading(
        standard="US EPA AQI",
        scale_range="0–500",
        value=value,
        category="Hazardous (Beyond 500)",
        severity_level="hazardous",
        health_implication=_US_AQI_BANDS[-1][3],
        color_token="purple",
        status="available",
    )


def classify_european_aqi(value: int | None) -> AQIIndexReading:
    """Classify a numeric European AQI (EAQI) reading."""
    if value is None:
        return AQIIndexReading(
            standard="European AQI (EAQI)",
            scale_range="0–100+ (6-band scale)",
            value=None,
            category="Unavailable",
            severity_level="unknown",
            health_implication="European AQI was not returned by the upstream provider for this timestamp.",
            color_token="slate",
            status="unavailable",
        )

    for upper, category, severity, implication, color in _EAQI_BANDS:
        if value <= upper:
            return AQIIndexReading(
                standard="European AQI (EAQI)",
                scale_range="0–100+ (6-band scale)",
                value=value,
                category=category,
                severity_level=severity,
                health_implication=implication,
                color_token=color,
                status="available",
            )

    return AQIIndexReading(
        standard="European AQI (EAQI)",
        scale_range="0–100+ (6-band scale)",
        value=value,
        category="Extremely Poor",
        severity_level="hazardous",
        health_implication=_EAQI_BANDS[-1][3],
        color_token="purple",
        status="available",
    )


def build_pollutant_reading(
    code: str,
    value: float | None,
    unit: str = "μg/m³",
) -> PollutantReading:
    """Build a validated PollutantReading preserving missing values without substitution."""
    meta = _POLLUTANT_METADATA[code]
    who = float(meta["who"]) if meta["who"] is not None else None
    cpcb = float(meta["cpcb"]) if meta["cpcb"] is not None else None
    available = value is not None

    return PollutantReading(
        code=code,  # type: ignore[arg-type]
        name=str(meta["name"]),
        value=round(value, 1) if value is not None else None,
        unit=unit,
        status="available" if available else "unavailable",
        who_24h_guideline=who,
        cpcb_24h_standard=cpcb,
        exceeds_who_guideline=(value > who) if (value is not None and who is not None) else None,
        exceeds_cpcb_standard=(value > cpcb) if (value is not None and cpcb is not None) else None,
    )
