"""Tests for personalization, recommendation engines, and deterministic impact math."""

from app.schemas.profile import HouseholdProfile
from app.schemas.sustainability import SustainabilityInput
from app.services.recommendation_engine import (
    generate_commute_comparison,
    generate_daily_action_plan,
    generate_indoor_air_guide,
)
from app.services.sustainability_service import calculate_sustainability_metrics


def test_daily_action_plan_personalizes_for_purifier_and_profile(sample_snapshot):
    with_purifier = HouseholdProfile(
        profile_type="working_parent",
        commute_method="solo_car",
        has_air_purifier=True,
        household_size=4,
    )
    without_purifier = HouseholdProfile(
        profile_type="senior_citizen",
        commute_method="remote_hybrid",
        has_air_purifier=False,
        household_size=2,
    )

    plan_with = generate_daily_action_plan(sample_snapshot, with_purifier)
    plan_without = generate_daily_action_plan(sample_snapshot, without_purifier)

    assert len(plan_with.time_blocks) == 3
    assert [b.period for b in plan_with.time_blocks] == ["morning", "afternoon", "evening"]

    evening_with = plan_with.time_blocks[2].recommendations[0].recommended_action
    evening_without = plan_without.time_blocks[2].recommendations[0].recommended_action
    assert "HEPA air purifier" in evening_with
    assert "wet-mop" in evening_without.lower()


def test_commute_advisor_separates_emissions_and_exposure(sample_snapshot):
    profile = HouseholdProfile(profile_type="daily_commuter", commute_method="solo_car")
    result = generate_commute_comparison(sample_snapshot, profile, one_way_distance_km=15.0)

    metro = next(o for o in result.options if o.mode == "metro_rail")
    walk = next(o for o in result.options if o.mode == "walk_cycle")
    solo_car = next(o for o in result.options if o.mode == "solo_car")

    assert metro.estimated_co2_kg_round_trip < solo_car.estimated_co2_kg_round_trip
    assert metro.co2_savings_vs_solo_car_kg > 3.0
    # Under severe sample PM2.5 (195 μg/m³), walking has 0 tailpipe CO2 yet high personal inhalation exposure
    assert walk.estimated_co2_kg_round_trip == 0.0
    assert walk.relative_pollution_exposure == "high"
    assert "tailpipe emissions" in result.emissions_vs_exposure_note.lower()


def test_indoor_guide_includes_realistic_plant_limitations(sample_snapshot):
    profile = HouseholdProfile(has_air_purifier=False)
    guide = generate_indoor_air_guide(sample_snapshot, profile)
    plants_section = next(s for s in guide.sections if s.category == "indoor_plants")
    assert "cannot replace" in plants_section.summary.lower()
    assert "substitute for hepa" in plants_section.evidence_and_limitations.lower()


def test_sustainability_calculation_accuracy():
    inp = SustainabilityInput(
        solo_car_trips_replaced_with_metro_per_week=4,
        solo_two_wheeler_trips_replaced_per_week=2,
        errands_combined_per_week=2,
        short_trips_walked_or_cycled_per_week=2,
        average_trip_distance_km=10.0,
        short_errand_distance_km=2.0,
        reduced_incense_or_biomass_hours_per_week=4.0,
        smart_purifier_eco_hours_per_week=10.0,
    )
    metrics = calculate_sustainability_metrics(inp)

    # Car->Metro: 4*10*(0.171-0.028) = 5.72
    # 2W->Metro: 2*10*(0.045-0.028) = 0.34
    # Errands: 2*2*0.171 = 0.684
    # Walk/Cycle: 2*2*0.045 = 0.18
    # Purifier Eco: 10*0.025*0.71 = 0.1775
    # Sum = 7.1015 -> rounded 7.10
    assert metrics.weekly_co2_avoided_kg == 7.1
    assert metrics.weekly_trips_avoided == 10
    assert metrics.weekly_fuel_saved_liters > 3.0
    assert len(metrics.assumptions) >= 4
