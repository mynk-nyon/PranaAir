"""Deterministic fallback AIProvider grounded in live readings and verified rules."""

from __future__ import annotations

from app.ai.base import AIProvider
from app.schemas.ai import (
    AssistantActionCard,
    AssistantStructuredOutput,
    ChatHistoryTurn,
    ExplainImpactResponse,
)
from app.schemas.air_quality import AirQualitySnapshot
from app.schemas.profile import HouseholdProfile
from app.schemas.sustainability import SustainabilityMetrics
from app.services.recommendation_engine import (
    generate_commute_comparison,
    generate_daily_action_plan,
    generate_indoor_air_guide,
)


def _format_pollutant(snapshot: AirQualitySnapshot, code: str) -> str:
    val = next((p.value for p in snapshot.pollutants if p.code == code), None)
    return f"{val:.1f} μg/m³" if val is not None else "unavailable"


def _respond_commute(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,
    pm25_str: str,
) -> tuple[str, list[str], list[AssistantActionCard]]:
    commute = generate_commute_comparison(snapshot, profile, max(1.0, profile.commute_distance_km_one_way))
    best = next((o for o in commute.options if o.is_recommended), commute.options[0])
    aqi = snapshot.primary_aqi
    answer = (
        f"In {snapshot.location.city}, live conditions show {aqi.standard} {aqi.value} ({aqi.category}) with PM2.5 at {pm25_str}. "
        f"{commute.recommendation_summary} Switching from solo petrol driving saves roughly "
        f"{best.co2_savings_vs_solo_car_kg:.2f} kg CO₂ per round trip while keeping personal inhalation exposure "
        f"at '{best.relative_pollution_exposure}'. {commute.emissions_vs_exposure_note}"
    )
    takeaways = [
        f"Recommended commute: {best.label} ({best.estimated_co2_kg_round_trip:.2f} kg CO₂ round trip).",
        f"CO₂ savings vs solo petrol car: {best.co2_savings_vs_solo_car_kg:.2f} kg/day.",
        "Wear a snug N95/FFP2 during first/last-mile outdoor walks when PM2.5 > 55 μg/m³.",
    ]
    cards = [
        AssistantActionCard(
            pillar="Low-Emission Daily Routines",
            action=f"Prefer {best.label} for your {profile.commute_distance_km_one_way:.0f} km commute.",
            rationale=best.exposure_rationale,
            caveat="First/last-mile exposure still depends on roadside traffic density.",
        ),
        AssistantActionCard(
            pillar="Sustainable Alternatives & Impact",
            action="Batch evening errands along your return transit corridor.",
            rationale="Eliminates cold-start solo car/two-wheeler trips during peak evening inversion.",
            caveat="Savings assume replacing a solo motorized trip rather than induced travel.",
        ),
    ]
    return answer, takeaways, cards


def _respond_indoor(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,
    pm25_str: str,
) -> tuple[str, list[str], list[AssistantActionCard]]:
    indoor = generate_indoor_air_guide(snapshot, profile)
    aqi = snapshot.primary_aqi
    answer = (
        f"For indoor air optimization in {snapshot.location.city} (outdoor PM2.5: {pm25_str}, {aqi.standard}: {aqi.value}), "
        f"{indoor.recommended_ventilation_window} {indoor.purifier_schedule_advice} "
        "Avoid indoor combustion (incense/dhoop/candles) and rely on wet mopping plus kitchen exhaust during cooking."
    )
    takeaways = [
        indoor.recommended_ventilation_window,
        indoor.purifier_schedule_advice,
        "Houseplants do NOT replace HEPA filtration or controlled ventilation for fine PM2.5.",
    ]
    cards = [
        AssistantActionCard(
            pillar="Indoor Air Quality Optimization",
            action=indoor.recommended_ventilation_window,
            rationale="Targets midday thermal mixing when ambient PM2.5 dips relative to morning/night.",
            caveat="On stagnant haze days, keep ventilation brief (10–15 min).",
        ),
        AssistantActionCard(
            pillar="Indoor Air Quality Optimization",
            action="Run kitchen exhaust before frying and switch dry sweeping to wet mopping.",
            rationale="Prevents indoor cooking aerosols and re-suspended dust from compounding outdoor smog.",
            caveat="Keep windows closed in bedrooms while HEPA purifier operates.",
        ),
    ]
    return answer, takeaways, cards


def _respond_sustainability(
    metrics: SustainabilityMetrics,
) -> tuple[str, list[str], list[AssistantActionCard]]:
    answer = (
        f"Based on your deterministic Sustainability Tracker inputs, your routine avoids "
        f"{metrics.weekly_co2_avoided_kg:.2f} kg CO₂/week ({metrics.monthly_co2_avoided_kg:.2f} kg/month) "
        f"and saves {metrics.weekly_fuel_saved_liters:.2f} L of fuel/week across "
        f"{metrics.weekly_trips_avoided} avoided solo vehicle trips."
    )
    takeaways = [
        f"Monthly CO₂ avoided: {metrics.monthly_co2_avoided_kg:.2f} kg CO₂.",
        f"Estimated fuel saved: {metrics.monthly_fuel_saved_liters:.2f} L/month (~₹{metrics.estimated_monthly_fuel_cost_saved_inr:.0f}).",
        "Combining errands and shifting solo car trips to Metro account for the largest share of avoided emissions.",
    ]
    cards = [
        AssistantActionCard(
            pillar="Sustainable Alternatives & Impact",
            action="Maintain your highest-leverage Metro and combined-errand swaps each week.",
            rationale="Each 10 km solo petrol car trip replaced by Metro avoids ~1.43 kg CO₂.",
            caveat="Actual savings vary with vehicle fuel economy and city grid mix.",
        ),
    ]
    return answer, takeaways, cards


def _respond_general(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,
    pm25_str: str,
) -> tuple[str, list[str], list[AssistantActionCard]]:
    daily_plan = generate_daily_action_plan(snapshot, profile)
    indoor = generate_indoor_air_guide(snapshot, profile)
    morning_top = daily_plan.time_blocks[0].recommendations[0]
    evening_top = daily_plan.time_blocks[2].recommendations[0]
    aqi = snapshot.primary_aqi

    answer = (
        f"In {snapshot.location.city} at {snapshot.source.observation_time_local} ({snapshot.source.timezone}), "
        f"{aqi.standard} is {aqi.value if aqi.value is not None else 'unavailable'} ({aqi.category}) with PM2.5 at {pm25_str}. "
        f"{aqi.health_implication} For your {daily_plan.profile_type} profile: "
        f"{morning_top.recommended_action} Later today, {indoor.recommended_ventilation_window}"
    )
    takeaways = [
        f"Current {aqi.standard}: {aqi.value} ({aqi.category}) • PM2.5: {pm25_str}.",
        f"Cleanest forecast window: {snapshot.cleanest_upcoming_window or 'Midday afternoon'}.",
        morning_top.recommended_action,
    ]
    cards = [
        AssistantActionCard(
            pillar=morning_top.pillar,
            action=morning_top.recommended_action,
            rationale=morning_top.reason,
            caveat=morning_top.limitations_or_uncertainty,
        ),
        AssistantActionCard(
            pillar=evening_top.pillar,
            action=evening_top.recommended_action,
            rationale=evening_top.reason,
            caveat=evening_top.limitations_or_uncertainty,
        ),
    ]
    return answer, takeaways, cards


class DeterministicRecommendationProvider(AIProvider):
    """Rule-based environmental advisor producing validated structured output without external LLM calls."""

    @property
    def provider_id(self) -> str:
        return "deterministic_fallback"

    @property
    def model_name(self) -> str:
        return "PranaAir Deterministic Environmental Engine v1"

    async def generate_chat_response(
        self,
        *,
        sanitized_question: str,
        snapshot: AirQualitySnapshot,
        profile: HouseholdProfile,
        history: list[ChatHistoryTurn],
        sustainability_metrics: SustainabilityMetrics | None,
    ) -> AssistantStructuredOutput:
        del history
        q = sanitized_question.lower()
        pm25_str = _format_pollutant(snapshot, "pm2_5")
        pm10_str = _format_pollutant(snapshot, "pm10")
        no2_str = _format_pollutant(snapshot, "no2")
        aqi = snapshot.primary_aqi

        cited = [
            f"{snapshot.location.city} ({snapshot.source.observation_time_local} {snapshot.source.timezone})",
            f"{aqi.standard}: {aqi.value if aqi.value is not None else 'Unavailable'} ({aqi.category})",
            f"PM2.5: {pm25_str} | PM10: {pm10_str} | NO₂: {no2_str}",
        ]
        if snapshot.cleanest_upcoming_window:
            cited.append(f"Cleanest upcoming 3h window: {snapshot.cleanest_upcoming_window}")

        if any(w in q for w in ("commute", "metro", "car", "drive", "bike", "walk", "cycle", "travel", "office")):
            answer, takeaways, cards = _respond_commute(snapshot, profile, pm25_str)
        elif any(w in q for w in ("indoor", "window", "purifier", "hepa", "plant", "home", "kitchen", "ventilation", "sleep")):
            answer, takeaways, cards = _respond_indoor(snapshot, profile, pm25_str)
        elif any(w in q for w in ("impact", "carbon", "co2", "fuel", "sustainab", "save", "savings")) and sustainability_metrics:
            answer, takeaways, cards = _respond_sustainability(sustainability_metrics)
        else:
            answer, takeaways, cards = _respond_general(snapshot, profile, pm25_str)

        return AssistantStructuredOutput(
            answer=answer,
            key_takeaways=takeaways,
            recommended_actions=cards,
            cited_data_points=cited,
            uncertainty_note=(
                "Readings are sourced from Open-Meteo's CAMS regional atmospheric model (not a street-side sensor). "
                "Local traffic corridors and indoor cooking/incense can create higher micro-scale PM2.5."
            ),
        )

    async def explain_sustainability_impact(
        self,
        *,
        city: str,
        profile: HouseholdProfile,
        metrics: SustainabilityMetrics,
    ) -> ExplainImpactResponse:
        del profile
        top_source = max(metrics.impact_breakdown.items(), key=lambda kv: kv[1])[0].replace("_", " ")
        explanation = (
            f"For your household routine in {city}, these deterministic calculations show an estimated "
            f"{metrics.weekly_co2_avoided_kg:.2f} kg CO₂ avoided per week ({metrics.monthly_co2_avoided_kg:.2f} kg/month, "
            f"{metrics.annual_co2_avoided_kg:.1f} kg/year). Across {metrics.weekly_trips_avoided} avoided or shifted "
            f"vehicle journeys each week, you save approximately {metrics.monthly_fuel_saved_liters:.2f} liters of petrol "
            f"per month (about ₹{metrics.estimated_monthly_fuel_cost_saved_inr:.0f} at ₹102/L). The largest contributor "
            f"in your breakdown is '{top_source}'."
        )
        highlights = [
            f"Weekly CO₂ avoided: {metrics.weekly_co2_avoided_kg:.2f} kg ({metrics.monthly_co2_avoided_kg:.2f} kg/month)",
            f"Monthly fuel conserved: {metrics.monthly_fuel_saved_liters:.2f} L (~₹{metrics.estimated_monthly_fuel_cost_saved_inr:.0f})",
            f"Active sustainable habits: {metrics.sustainable_actions_adopted} | Weekly solo trips avoided: {metrics.weekly_trips_avoided}",
        ]
        return ExplainImpactResponse(
            provider_used="deterministic_fallback",
            model_name=self.model_name,
            explanation=explanation,
            key_highlights=highlights,
            limitations_note=metrics.methodology_note,
        )
