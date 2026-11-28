"""Deterministic sustainability and carbon impact calculation engine.

All calculations use documented, conservative Indian urban transport and
household factors. GenAI explains these results but never modifies them.
"""

from app.schemas.sustainability import (
    CalculationAssumption,
    SustainabilityInput,
    SustainabilityMetrics,
)

# Documented calculation constants (conservative Indian urban averages)
CAR_CO2_KG_PER_KM = 0.171          # Mid-size petrol passenger car (~14 km/L, ~2.39 kg CO2/L petrol)
TWO_WHEELER_CO2_KG_PER_KM = 0.045  # Petrol scooter/motorcycle (~48 km/L)
METRO_CO2_KG_PER_PKM = 0.028       # Urban electric metro rail per passenger-km (India grid avg)
CAR_LITERS_PER_KM = 1.0 / 14.0
TWO_WHEELER_LITERS_PER_KM = 1.0 / 48.0
PETROL_PRICE_INR_PER_LITER = 102.0  # Illustrative Indian metro average petrol price
PURIFIER_ECO_KWH_SAVED_PER_HOUR = 0.025  # Fan/auto speed stepping down from Turbo (~45W) to Sleep/Eco (~20W)
GRID_CO2_KG_PER_KWH = 0.71         # CEA India grid emission factor (~0.71 kg CO2/kWh)
WEEKS_PER_MONTH = 4.33


def calculate_sustainability_metrics(payload: SustainabilityInput) -> SustainabilityMetrics:
    """Compute deterministic weekly, monthly, and annual impact metrics."""
    car_to_metro_km = payload.solo_car_trips_replaced_with_metro_per_week * payload.average_trip_distance_km
    two_wheeler_to_metro_km = payload.solo_two_wheeler_trips_replaced_per_week * payload.average_trip_distance_km
    errands_km_avoided = payload.errands_combined_per_week * payload.short_errand_distance_km
    walk_cycle_km = payload.short_trips_walked_or_cycled_per_week * payload.short_errand_distance_km

    co2_car_metro = max(0.0, car_to_metro_km * (CAR_CO2_KG_PER_KM - METRO_CO2_KG_PER_PKM))
    co2_2w_metro = max(0.0, two_wheeler_to_metro_km * (TWO_WHEELER_CO2_KG_PER_KM - METRO_CO2_KG_PER_PKM))
    co2_errands = errands_km_avoided * CAR_CO2_KG_PER_KM
    co2_walk_cycle = walk_cycle_km * TWO_WHEELER_CO2_KG_PER_KM
    co2_purifier_eco = (
        payload.smart_purifier_eco_hours_per_week
        * PURIFIER_ECO_KWH_SAVED_PER_HOUR
        * GRID_CO2_KG_PER_KWH
    )

    weekly_co2 = round(
        co2_car_metro + co2_2w_metro + co2_errands + co2_walk_cycle + co2_purifier_eco,
        2,
    )
    monthly_co2 = round(weekly_co2 * WEEKS_PER_MONTH, 2)
    annual_co2 = round(weekly_co2 * 52.0, 1)

    weekly_fuel = round(
        (car_to_metro_km + errands_km_avoided) * CAR_LITERS_PER_KM
        + (two_wheeler_to_metro_km + walk_cycle_km) * TWO_WHEELER_LITERS_PER_KM,
        2,
    )
    monthly_fuel = round(weekly_fuel * WEEKS_PER_MONTH, 2)
    monthly_fuel_inr = round(monthly_fuel * PETROL_PRICE_INR_PER_LITER, 0)

    weekly_trips_avoided = (
        payload.solo_car_trips_replaced_with_metro_per_week
        + payload.solo_two_wheeler_trips_replaced_per_week
        + payload.errands_combined_per_week
        + payload.short_trips_walked_or_cycled_per_week
    )

    actions_adopted = sum(
        1
        for count in (
            payload.solo_car_trips_replaced_with_metro_per_week,
            payload.solo_two_wheeler_trips_replaced_per_week,
            payload.errands_combined_per_week,
            payload.short_trips_walked_or_cycled_per_week,
            payload.reduced_incense_or_biomass_hours_per_week,
            payload.smart_purifier_eco_hours_per_week,
        )
        if count > 0
    )

    assumptions = [
        CalculationAssumption(
            parameter="Petrol passenger car emission factor",
            value=f"{CAR_CO2_KG_PER_KM:.3f} kg CO₂/km (14 km/L)",
            source_note="Conservative Indian urban petrol passenger car benchmark (India GHG Program / ARAI).",
        ),
        CalculationAssumption(
            parameter="Two-wheeler emission factor",
            value=f"{TWO_WHEELER_CO2_KG_PER_KM:.3f} kg CO₂/km (48 km/L)",
            source_note="Typical 110–125cc commuter scooter/motorcycle average.",
        ),
        CalculationAssumption(
            parameter="Urban Metro rail factor",
            value=f"{METRO_CO2_KG_PER_PKM:.3f} kg CO₂/passenger-km",
            source_note="Grid-averaged urban electric rail intensity; varies by city renewable share.",
        ),
        CalculationAssumption(
            parameter="India electricity grid factor",
            value=f"{GRID_CO2_KG_PER_KWH:.2f} kg CO₂/kWh",
            source_note="Central Electricity Authority (CEA) CO₂ baseline reference for purifier eco-scheduling.",
        ),
        CalculationAssumption(
            parameter="Fuel price reference",
            value=f"₹{PETROL_PRICE_INR_PER_LITER:.0f}/liter",
            source_note="Illustrative Indian urban petrol price; excludes maintenance/parking savings.",
        ),
    ]

    return SustainabilityMetrics(
        weekly_co2_avoided_kg=weekly_co2,
        monthly_co2_avoided_kg=monthly_co2,
        annual_co2_avoided_kg=annual_co2,
        weekly_fuel_saved_liters=weekly_fuel,
        monthly_fuel_saved_liters=monthly_fuel,
        weekly_trips_avoided=weekly_trips_avoided,
        sustainable_actions_adopted=actions_adopted,
        estimated_monthly_fuel_cost_saved_inr=monthly_fuel_inr,
        impact_breakdown={
            "car_to_metro_kg": round(co2_car_metro, 2),
            "two_wheeler_to_metro_kg": round(co2_2w_metro, 2),
            "trip_combining_kg": round(co2_errands, 2),
            "active_travel_kg": round(co2_walk_cycle, 2),
            "purifier_eco_mode_kg": round(co2_purifier_eco, 2),
        },
        assumptions=assumptions,
        methodology_note=(
            "Estimates compare avoided tailpipe and electricity-grid CO₂ using fixed per-km and per-kWh factors. "
            "Reduced indoor incense/biomass hours improve indoor PM2.5 health exposure but are not converted into "
            "speculative carbon credits."
        ),
    )
