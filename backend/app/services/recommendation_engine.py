"""Deterministic personalized recommendation engine for Daily Plan, Commute, and Indoor Air."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone

from app.schemas.air_quality import AirQualitySnapshot, HourlyPoint
from app.schemas.profile import HouseholdProfile
from app.schemas.recommendations import (
    ActionRecommendationItem,
    CommuteAdvisorResponse,
    CommuteComparisonOption,
    DailyActionPlanResponse,
    IndoorAirGuideResponse,
    IndoorGuideSection,
    TimeBlockPlan,
)
from app.services.sustainability_service import (
    CAR_CO2_KG_PER_KM,
    METRO_CO2_KG_PER_PKM,
    TWO_WHEELER_CO2_KG_PER_KM,
)

_SENSITIVE_PROFILES = {"senior_citizen", "family_young_children", "working_parent"}
_PROFILE_LABELS = {
    "daily_commuter": "Daily Commuter",
    "working_parent": "Working Parent",
    "family_young_children": "Family with Young Children",
    "senior_citizen": "Senior Citizen",
    "outdoor_athlete": "Outdoor Athlete",
    "student": "Student",
    "general_household": "General Household",
}
_BUS_CO2_PER_PKM = 0.042
_CARPOOL_CO2_PER_PKM = CAR_CO2_KG_PER_KM / 2.5


@dataclass(frozen=True)
class _PlanContext:
    city: str
    profile_label: str
    band: str
    is_sensitive: bool
    pm25_text: str
    aqi_text: str
    obs_time: str
    cleanest_note: str


def _extract_pm25_and_aqi(snapshot: AirQualitySnapshot) -> tuple[float | None, int | None]:
    pm25_item = next((p for p in snapshot.pollutants if p.code == "pm2_5"), None)
    return (pm25_item.value if pm25_item else None), snapshot.primary_aqi.value


def _slice_period_pm25_range(hourly: list[HourlyPoint], start_hour: int, end_hour: int) -> str | None:
    """Compute min–max PM2.5 across matching clock hours in the next 36h window."""
    vals: list[float] = []
    for pt in hourly[:36]:
        if "T" not in pt.timestamp or pt.pm2_5 is None:
            continue
        try:
            hour = int(pt.timestamp.split("T")[1][:2])
        except ValueError:
            continue
        if start_hour <= hour <= end_hour:
            vals.append(pt.pm2_5)
    return f"{min(vals):.1f}–{max(vals):.1f} μg/m³" if vals else None


def _severity_band(pm25: float | None, us_aqi: int | None) -> str:
    if us_aqi is not None:
        if us_aqi <= 100:
            return "low"
        if us_aqi <= 150:
            return "moderate"
        if us_aqi <= 200:
            return "high"
        return "severe"
    if pm25 is not None:
        if pm25 <= 35:
            return "low"
        if pm25 <= 55:
            return "moderate"
        if pm25 <= 150:
            return "high"
        return "severe"
    return "unknown"


def _build_morning_block(snapshot: AirQualitySnapshot, profile: HouseholdProfile, ctx: _PlanContext) -> TimeBlockPlan:
    if ctx.band in {"severe", "high"}:
        exercise_action = (
            "Move morning exercise indoors (mobility, yoga, or indoor cycling) and wear a snug N95/FFP2 respirator "
            "if outdoor travel or school drop-off is unavoidable."
        )
        exercise_reason = (
            f"Cool winter morning boundary-layer inversions trap fine particulates near ground level; current readings "
            f"show PM2.5 at {ctx.pm25_text} (AQI {ctx.aqi_text}), which elevates inhaled dose during brisk breathing."
        )
        vent_action = "Keep exterior windows and balcony doors closed through mid-morning."
    elif ctx.band == "moderate":
        exercise_action = (
            "Keep outdoor sessions light-to-moderate away from arterial roads, or shift high-intensity runs to midday."
            if (ctx.is_sensitive or profile.profile_type == "outdoor_athlete")
            else "Proceed with moderate morning activity on green/low-traffic lanes; avoid main road intersections."
        )
        exercise_reason = (
            f"Current PM2.5 is {ctx.pm25_text} (AQI {ctx.aqi_text}); traffic-corridor spikes can push local exposure "
            f"higher for {ctx.profile_label.lower()} routines."
        )
        vent_action = "Limit morning cross-ventilation to 10–15 minutes unless traffic smoke is visible."
    else:
        exercise_action = "Outdoor walking, jogging, or cycling is suitable; prefer parks or low-traffic streets."
        exercise_reason = f"Current PM2.5 ({ctx.pm25_text}) and AQI ({ctx.aqi_text}) indicate relatively dispersed morning air."
        vent_action = "Open cross-ventilating windows for 20–30 minutes to refresh indoor CO₂."

    commute_action = (
        f"Switch today's {profile.commute_distance_km_one_way:.0f} km one-way trip to Metro/enclosed public transit "
        "or batch errands into a single journey."
        if profile.commute_method in {"solo_car", "solo_two_wheeler"}
        else f"Continue using enclosed/low-emission transit ({profile.commute_method.replace('_', ' ')}) and combine any return errands."
    )

    return TimeBlockPlan(
        period="morning",
        label="Morning Routine",
        time_window="06:00 – 11:30",
        window_outlook="Highest inversion risk between sunrise and 09:30 in Indian winter conditions.",
        estimated_pm2_5_range=_slice_period_pm25_range(snapshot.hourly_trend, 6, 11),
        recommendations=[
            ActionRecommendationItem(
                pillar="Low-Emission Daily Routines",
                title="Morning Activity & Respiratory Protection",
                recommended_action=exercise_action,
                reason=exercise_reason,
                supporting_data=f"Observed {ctx.obs_time} ({snapshot.source.timezone}): PM2.5 = {ctx.pm25_text}, {snapshot.primary_aqi.standard} = {ctx.aqi_text}.",
                expected_benefit="Reduces peak morning particulate inhalation when breathing rate is elevated.",
                limitations_or_uncertainty="Regional model estimates (Open-Meteo CAMS) may understate hyper-local roadside or construction dust peaks.",
                priority="high" if ctx.band in {"high", "severe"} else "medium",
            ),
            ActionRecommendationItem(
                pillar="Low-Emission Daily Routines",
                title="Smart Morning Commute & Trip Planning",
                recommended_action=commute_action,
                reason=f"Tailored for {ctx.profile_label} ({profile.work_schedule}): enclosed rail reduces both tailpipe CO₂ and personal road-corridor inhalation compared with open two-wheelers.",
                supporting_data=f"Profile commute: {profile.commute_method.replace('_', ' ')}, {profile.commute_distance_km_one_way:.1f} km one-way.",
                expected_benefit="Cuts per-km transport CO₂ while shielding commuters from exhaust plumes at traffic signals.",
                limitations_or_uncertainty="Actual exposure inside transit depends on station crowding and train filtration.",
                priority="high",
            ),
            ActionRecommendationItem(
                pillar="Indoor Air Quality Optimization",
                title="Morning Window & Draft Control",
                recommended_action=vent_action,
                reason="Preventing cool smog-laden outdoor air from pooling indoors keeps baseline bedroom PM2.5 lower.",
                supporting_data=f"Cleanest upcoming window: {ctx.cleanest_note}.",
                expected_benefit="Avoids unnecessary morning infiltration spike.",
                limitations_or_uncertainty="Older window frames still allow infiltration; wet-seal gaps where practical.",
                priority="medium",
            ),
        ],
    )


def _build_afternoon_block(snapshot: AirQualitySnapshot, profile: HouseholdProfile, ctx: _PlanContext) -> TimeBlockPlan:
    vent_action = (
        f"Use the cleanest forecasted window ({ctx.cleanest_note}) for a brief 15–20 minute controlled cross-ventilation if outdoor haze visibly clears; otherwise rely on kitchen exhaust."
        if ctx.band in {"high", "severe"}
        else f"Open opposite-side windows for 25–30 minutes during {ctx.cleanest_note} to flush indoor CO₂ and cooking aerosols."
    )

    return TimeBlockPlan(
        period="afternoon",
        label="Afternoon Window",
        time_window="12:00 – 16:30",
        window_outlook="Thermal mixing usually creates the lowest particulate concentrations of the day.",
        estimated_pm2_5_range=_slice_period_pm25_range(snapshot.hourly_trend, 12, 16),
        recommendations=[
            ActionRecommendationItem(
                pillar="Indoor Air Quality Optimization",
                title="Strategic Midday Ventilation",
                recommended_action=vent_action,
                reason="Daytime solar heating raises the atmospheric mixing height, diluting trapped surface pollutants.",
                supporting_data=f"Upcoming forecast cleanest 3h window: {ctx.cleanest_note}.",
                expected_benefit="Refreshes indoor oxygen/CO₂ levels with lower outdoor PM2.5 penalty than morning or night.",
                limitations_or_uncertainty="On stagnant overcast winter days, midday dispersion improvement can remain modest.",
                priority="medium",
            ),
            ActionRecommendationItem(
                pillar="Low-Emission Daily Routines",
                title="Combine Errands & Shift Outdoor Tasks",
                recommended_action=(
                    "Schedule necessary outdoor errands, elder medical visits, or light walks during midday rather than dusk, "
                    "and combine grocery/pharmacy stops into one loop."
                ),
                reason="Consolidating trips eliminates cold-start vehicle emissions and takes advantage of better midday dispersion.",
                supporting_data=f"Household size: {profile.household_size}; Peak pollution forecast: {snapshot.peak_pollution_window or 'evening hours'}.",
                expected_benefit="Avoids 1–2 extra short motorized trips and lowers cumulative PM2.5 exposure.",
                limitations_or_uncertainty="Work schedules may restrict midday flexibility; batch stops along the return commute if needed.",
                priority="medium",
            ),
        ],
    )


def _build_evening_block(snapshot: AirQualitySnapshot, profile: HouseholdProfile, ctx: _PlanContext) -> TimeBlockPlan:
    evening_range = _slice_period_pm25_range(snapshot.hourly_trend, 17, 22)
    if profile.has_air_purifier:
        purifier_action = (
            "Run HEPA air purifier on Medium/High for 45–60 minutes before bedtime in occupied bedrooms, then switch to Sleep/Auto mode overnight."
            if ctx.band in {"high", "severe"}
            else "Run HEPA purifier on Auto/Eco mode in the primary bedroom during evening cooking and sleeping hours."
        )
    else:
        purifier_action = (
            "Create a low-dust 'clean room' bedroom: keep doors/windows latched after 17:30, wet-mop floors (never dry sweep), "
            "and place a damp rolled towel along major door gaps."
        )

    return TimeBlockPlan(
        period="evening",
        label="Evening & Next-Day Prep",
        time_window="17:00 – 22:30",
        window_outlook="Evening traffic peak + falling temperatures rapidly rebuild ground-level smog.",
        estimated_pm2_5_range=evening_range,
        recommendations=[
            ActionRecommendationItem(
                pillar="Indoor Air Quality Optimization",
                title="Bedroom Air Protection & Filtration",
                recommended_action=purifier_action,
                reason="Evening cooling traps vehicular and cooking emissions overnight, affecting 7–8 hours of sleep exposure.",
                supporting_data=f"Air purifier available: {'Yes' if profile.has_air_purifier else 'No (low-cost containment mode)'}; Evening forecast PM2.5: {evening_range or ctx.pm25_text}.",
                expected_benefit="Lowers overnight indoor fine particle concentration during prolonged sleep hours.",
                limitations_or_uncertainty="Without an indoor PM2.5 sensor, actual indoor reduction depends on room sealing and purifier CADR.",
                priority="high",
            ),
            ActionRecommendationItem(
                pillar="Indoor Air Quality Optimization",
                title="Zero-Combustion Kitchen & Home Practices",
                recommended_action=(
                    "Always run kitchen exhaust or crack only the kitchen window while frying/tadka, avoid incense sticks (agarbatti), "
                    "dhoop, or scented candles tonight, and wet-wipe dusty surfaces."
                ),
                reason="Indoor combustion sources can spike indoor PM2.5 above outdoor levels even with closed windows.",
                supporting_data=f"Household profile: {ctx.profile_label} (size {profile.household_size}).",
                expected_benefit="Prevents avoidable indoor PM2.5 and ultrafine particle surges.",
                limitations_or_uncertainty="Cultural/religious practices vary; even reducing duration or ventilating the specific room helps.",
                priority="high",
            ),
            ActionRecommendationItem(
                pillar="Sustainable Alternatives & Impact",
                title="Prepare Next-Day Low-Emission Commute",
                recommended_action=(
                    "Pack N95 masks, recharge transit smartcard, and confirm carpool/metro timing tonight so tomorrow's rush doesn't force a solo vehicle trip."
                ),
                reason="Pre-commute preparation is the single strongest predictor of sticking to Metro or carpooling on busy mornings.",
                supporting_data=f"City: {ctx.city}; Peak window outlook: {snapshot.peak_pollution_window or 'early morning & late evening'}.",
                expected_benefit="Sustains weekly CO₂ and fuel savings without morning stress.",
                limitations_or_uncertainty="Last-mile transit availability varies by neighbourhood.",
                priority="low",
            ),
        ],
    )


def generate_daily_action_plan(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,
    *,
    generation_mode: str = "deterministic_engine",
) -> DailyActionPlanResponse:
    """Build Morning, Afternoon, and Evening plans grounded in verified environmental readings."""
    pm25, us_aqi = _extract_pm25_and_aqi(snapshot)
    pm25_text = f"{pm25:.1f} μg/m³" if pm25 is not None else "unavailable"
    aqi_text = f"{us_aqi} ({snapshot.primary_aqi.standard})" if us_aqi is not None else "unavailable"
    profile_label = _PROFILE_LABELS.get(profile.profile_type, "Household")

    ctx = _PlanContext(
        city=snapshot.location.city,
        profile_label=profile_label,
        band=_severity_band(pm25, us_aqi),
        is_sensitive=profile.profile_type in _SENSITIVE_PROFILES,
        pm25_text=pm25_text,
        aqi_text=aqi_text,
        obs_time=snapshot.source.observation_time_local,
        cleanest_note=snapshot.cleanest_upcoming_window or "midday afternoon hours (typically 13:00–16:00)",
    )

    return DailyActionPlanResponse(
        city=ctx.city,
        profile_type=profile_label,
        generated_at_utc=datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        aqi_summary=f"{snapshot.primary_aqi.standard}: {aqi_text} ({snapshot.primary_aqi.category}) • PM2.5: {pm25_text}",
        source_provider=snapshot.source.provider_name,
        time_blocks=[
            _build_morning_block(snapshot, profile, ctx),
            _build_afternoon_block(snapshot, profile, ctx),
            _build_evening_block(snapshot, profile, ctx),
        ],
        generation_mode=generation_mode,  # type: ignore[arg-type]
    )


def _compute_commute_options(
    round_trip_km: float,
    solo_car_co2: float,
    severe_smog: bool,
    walk_viable: bool,
) -> tuple[str, str, list[CommuteComparisonOption]]:
    """Build scored commute mode comparisons separating CO2 emissions from inhalation exposure."""
    raw_options = [
        ("remote_hybrid", "Remote Work / Shift Timing", 0.0, "low",
         "Eliminates road-corridor travel entirely during peak rush hours.",
         ["Zero commute tailpipe emissions", "Avoids peak traffic exposure"],
         ["Only feasible for desk-based roles or flexible days"], 90 if severe_smog else 75),
        ("metro_rail", "Urban Metro Rail (+ Short Last Mile)", round(round_trip_km * METRO_CO2_KG_PER_PKM, 2),
         "low" if not severe_smog else "moderate",
         "Enclosed / underground stations and AC coaches buffer riders from direct tailpipe exhaust compared with open roads.",
         ["~84% lower CO₂/km than solo petrol car", "Predictable travel time, lower roadside exhaust inhalation"],
         ["Requires first/last-mile connection; wear N95 during outdoor walk in smog"], 96),
        ("public_bus", "AC / Electric Public Bus", round(round_trip_km * _BUS_CO2_PER_PKM, 2),
         "moderate" if not severe_smog else "elevated",
         "High passenger occupancy lowers emissions per person; non-AC buses experience open-window road dust.",
         ["~75% lower CO₂/km than solo car", "Affordable and widely connected"],
         ["Road congestion delays; non-AC buses expose riders to roadside PM"], 82),
        ("carpool", "Carpool / Shared Cab (2–3 Riders)", round(round_trip_km * _CARPOOL_CO2_PER_PKM, 2), "moderate",
         "Cabin recirculation mode filters coarse dust; splits fuel and emissions across riders.",
         ["60% lower per-person CO₂ than solo driving", "Enclosed cabin shields against dust"],
         ["Still contributes to road congestion; requires schedule coordination"], 78),
        ("walk_cycle", "Walking or Cycling", 0.0, "moderate" if not severe_smog else "high",
         "Zero tailpipe emissions, but increased breathing rate (2–4x rest) elevates inhaled PM2.5 dose when outdoor air is unhealthy.",
         ["Zero fuel cost and zero emissions", "Great cardiovascular benefit on clean days"],
         ["High personal PM2.5 inhalation dose during severe smog or next to heavy diesel traffic" if severe_smog else "Not practical beyond ~4–5 km in heavy rain or heat"],
         88 if walk_viable else 35),
        ("solo_two_wheeler", "Solo Two-Wheeler", round(round_trip_km * TWO_WHEELER_CO2_KG_PER_KM, 2), "high",
         "Lowest motorized fuel burn, yet riders sit directly in exhaust wakes with zero cabin barrier.",
         ["Lower CO₂ and fuel than a solo car", "Fast through congestion"],
         ["Highest direct roadside PM2.5 & NO₂ inhalation exposure; N95 under helmet essential"], 45),
        ("solo_car", "Solo Petrol Car", solo_car_co2, "moderate",
         "Cabin AC recirculation reduces personal particle intake vs open riders, but generates highest per-person tailpipe CO₂ and urban congestion.",
         ["Door-to-door shelter with cabin AC recirculation"],
         ["Highest per-person CO₂ and fuel cost; worsens urban NO₂/PM congestion"], 40),
    ]

    best = max(raw_options, key=lambda o: o[7])
    options = [
        CommuteComparisonOption(
            mode=mode,
            label=label,
            estimated_co2_kg_round_trip=co2,
            co2_savings_vs_solo_car_kg=round(max(0.0, solo_car_co2 - co2), 2),
            relative_pollution_exposure=exposure,  # type: ignore[arg-type]
            exposure_rationale=rationale,
            advantages=adv,
            disadvantages=dis,
            is_recommended=(mode == best[0]),
        )
        for mode, label, co2, exposure, rationale, adv, dis, _ in raw_options
    ]
    return best[0], best[1], options


def generate_commute_comparison(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,  # kept in signature for API/caller symmetry
    one_way_distance_km: float,
) -> CommuteAdvisorResponse:
    """Compare commute modes, separating tailpipe emissions from personal inhalation exposure."""
    del profile
    pm25, us_aqi = _extract_pm25_and_aqi(snapshot)
    band = _severity_band(pm25, us_aqi)
    round_trip_km = one_way_distance_km * 2.0
    solo_car_co2 = round(round_trip_km * CAR_CO2_KG_PER_KM, 2)
    severe_smog = band in {"high", "severe"}
    walk_viable = one_way_distance_km <= 4.0 and not severe_smog

    best_mode, best_label, options = _compute_commute_options(
        round_trip_km, solo_car_co2, severe_smog, walk_viable
    )
    pm25_str = f"{pm25:.1f} μg/m³" if pm25 is not None else "unavailable"

    return CommuteAdvisorResponse(
        city=snapshot.location.city,
        one_way_distance_km=one_way_distance_km,
        current_pm2_5=pm25,
        current_us_aqi=us_aqi,
        recommended_mode=best_mode,
        recommendation_summary=(
            f"For a {one_way_distance_km:.1f} km one-way commute in {snapshot.location.city} (current PM2.5: {pm25_str}), "
            f"{best_label} offers the strongest balance of low emissions and controlled personal exposure."
        ),
        emissions_vs_exposure_note=(
            "Important distinction: Tailpipe emissions (kg CO₂ emitted to the atmosphere) are separate from personal "
            "pollution exposure (PM2.5/NO₂ you inhale). For example, cycling emits 0 kg CO₂, yet in severe smog it causes "
            "higher personal lung dose than riding inside an air-conditioned Metro coach."
        ),
        calculation_assumptions=[
            f"Solo petrol car baseline: {CAR_CO2_KG_PER_KM:.3f} kg CO₂/km over {round_trip_km:.1f} km round trip.",
            f"Urban Metro rail baseline: {METRO_CO2_KG_PER_PKM:.3f} kg CO₂/passenger-km.",
            f"AC/Electric Bus baseline: {_BUS_CO2_PER_PKM:.3f} kg CO₂/passenger-km; Carpool assumes 2.5 occupants.",
            "Personal exposure categories are qualitative comparisons based on enclosure and exertion level, not exact μg inhaled.",
        ],
        options=options,
    )


def generate_indoor_air_guide(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,
) -> IndoorAirGuideResponse:
    """Build actionable indoor air quality optimization guide adapted to live outdoor AQI."""
    pm25, us_aqi = _extract_pm25_and_aqi(snapshot)
    band = _severity_band(pm25, us_aqi)
    cleanest = snapshot.cleanest_upcoming_window or "13:00–16:00 midday window"

    if band in {"high", "severe"}:
        vent_window = f"Brief 10–15 min cross-ventilation ONLY during {cleanest}; keep tightly sealed at dawn/dusk."
        purifier_sched = (
            "Run HEPA purifier continuously in occupied rooms (Medium/High during evening peak, Auto/Sleep overnight)."
            if profile.has_air_purifier
            else "Without a purifier, prioritize bedroom draft-sealing, wet mopping, and exhaust-assisted cooking."
        )
    elif band == "moderate":
        vent_window = f"Open cross-windows for 20–30 min during {cleanest}; close during evening rush hour."
        purifier_sched = (
            "Operate HEPA purifier in bedrooms from 19:00 to 07:00 on Auto/Eco mode."
            if profile.has_air_purifier
            else "Ventilate at midday, keep bedroom doors shut near busy roads, and avoid indoor smoke."
        )
    else:
        vent_window = "Outdoor air is relatively clean; open windows morning and midday for healthy fresh-air exchange."
        purifier_sched = (
            "Eco/Auto mode only during cooking or dusty sweeping."
            if profile.has_air_purifier
            else "Natural cross-ventilation is effective today; keep basic dust hygiene."
        )

    cadr_guidance = (
        "Target 4–5 Air Changes per Hour (ACH) for severe Indian winter smog: for a typical 150 sq ft (14 m²) bedroom "
        "with 9 ft ceilings (~38 m³), choose a true HEPA (H13) unit with Clean Air Delivery Rate (CADR) ≥ 200–250 m³/h. "
        "Place 30–50 cm away from walls/curtains and avoid corner obstructions."
    )

    sections = [
        IndoorGuideSection(
            category="ventilation",
            title="Smart Window & Ventilation Timing",
            summary=vent_window,
            budget_tier="zero_cost",
            action_steps=[
                "Check the hourly PM2.5 trend before opening windows; avoid 06:00–09:30 and 18:30–23:00 winter inversions.",
                "Use cross-ventilation (two opposite windows open briefly) rather than leaving one window cracked all day.",
                "Add low-cost foam weatherstripping or door sweeps to bedrooms facing busy roads.",
            ],
            evidence_and_limitations="Natural ventilation dilutes indoor CO₂ and cooking fumes, but brings in outdoor PM2.5 whenever ambient air exceeds indoor levels.",
        ),
        IndoorGuideSection(
            category="air_purification",
            title="HEPA Air Purifier Placement, CADR & Maintenance",
            summary=purifier_sched,
            budget_tier="equipment",
            action_steps=[
                cadr_guidance,
                "Close bedroom doors and windows while the purifier runs so it cleans a bounded air volume.",
                "Vacuum or gently wipe the washable pre-filter every 10–14 days during winter smog; replace main HEPA filter every 6–12 months (not washed with water).",
                "Avoid 'ionizer / ozone-generating' modes, as ozone irritates airways.",
            ],
            evidence_and_limitations="True HEPA H13 filters capture ≥99.95% of 0.3 μm particles in the air passing through them, but effectiveness drops sharply if windows remain open or CADR is undersized.",
        ),
        IndoorGuideSection(
            category="household_practices",
            title="Zero-Cost Household Pollution Reduction",
            summary="Eliminating indoor combustion often cuts peak bedroom PM2.5 faster than running a purifier alone.",
            budget_tier="low_cost",
            action_steps=[
                "Turn on the kitchen chimney/exhaust fan 2 minutes before high-heat frying or tadka and keep it on 10 minutes after.",
                "Avoid burning agarbatti (incense), dhoop, mosquito coils, or scented candles inside closed winter rooms.",
                "Wet-mop floors and damp-wipe shelves instead of dry broom sweeping or feather dusting (which re-suspends settled PM10/PM2.5).",
                "Leave outdoor shoes at the entryway to keep tracked heavy dust out of living areas.",
            ],
            evidence_and_limitations="Indoor activities like frying and incense burning routinely generate short-term PM2.5 spikes above 200–500 μg/m³ in unventilated rooms.",
        ),
        IndoorGuideSection(
            category="indoor_plants",
            title="Indoor Plants: Realistic Benefits & Limitations",
            summary="Houseplants improve visual comfort and indoor humidity slightly, but CANNOT replace HEPA filtration or ventilation for PM2.5.",
            budget_tier="low_cost",
            action_steps=[
                "Keep hardy indoor plants (e.g., Snake Plant, Spider Plant, Peace Lily) for biophilic calm and dust-wiping on leaves.",
                "Wipe plant leaves weekly with a damp cloth so settled dust doesn't accumulate.",
                "Avoid damp, moldy potting soil in poorly ventilated bedrooms if family members have asthma or dust-mite allergies.",
            ],
            evidence_and_limitations=(
                "Scientific chamber studies show you would need dozens to hundreds of plants per square meter to match a single mechanical air purifier's CADR. "
                "Never rely on plants as a substitute for HEPA filtration or source control."
            ),
        ),
    ]

    return IndoorAirGuideResponse(
        city=snapshot.location.city,
        outdoor_pm2_5=pm25,
        outdoor_us_aqi=us_aqi,
        recommended_ventilation_window=vent_window,
        purifier_schedule_advice=purifier_sched,
        cadr_guidance=cadr_guidance,
        sections=sections,
    )
