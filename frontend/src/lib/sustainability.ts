import type {
  CalculationAssumption,
  SustainabilityInput,
  SustainabilityMetrics,
} from "@/types/prana";

/**
 * Deterministic TypeScript Sustainability Calculation Engine.
 * Matches backend/app/services/sustainability_service.py constants exactly.
 * Gemini explains these numbers but never overrides them.
 */
export const SUSTAINABILITY_CONSTANTS = {
  CAR_CO2_KG_PER_KM: 0.171,
  TWO_WHEELER_CO2_KG_PER_KM: 0.045,
  METRO_CO2_KG_PER_PKM: 0.028,
  CAR_LITERS_PER_KM: 1 / 14,
  TWO_WHEELER_LITERS_PER_KM: 1 / 48,
  PETROL_PRICE_INR_PER_LITER: 102,
  PURIFIER_ECO_KWH_SAVED_PER_HOUR: 0.025,
  GRID_CO2_KG_PER_KWH: 0.71,
  WEEKS_PER_MONTH: 4.33,
} as const;

export const DEFAULT_SUSTAINABILITY_INPUT: SustainabilityInput = {
  solo_car_trips_replaced_with_metro_per_week: 4,
  solo_two_wheeler_trips_replaced_per_week: 2,
  errands_combined_per_week: 2,
  short_trips_walked_or_cycled_per_week: 3,
  average_trip_distance_km: 10,
  short_errand_distance_km: 2.5,
  reduced_incense_or_biomass_hours_per_week: 5,
  smart_purifier_eco_hours_per_week: 14,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateSustainabilityImpact(input: SustainabilityInput): SustainabilityMetrics {
  const c = SUSTAINABILITY_CONSTANTS;
  const carToMetroKm = input.solo_car_trips_replaced_with_metro_per_week * input.average_trip_distance_km;
  const twoWToMetroKm = input.solo_two_wheeler_trips_replaced_per_week * input.average_trip_distance_km;
  const errandsKmAvoided = input.errands_combined_per_week * input.short_errand_distance_km;
  const walkCycleKm = input.short_trips_walked_or_cycled_per_week * input.short_errand_distance_km;

  const co2CarMetro = Math.max(0, carToMetroKm * (c.CAR_CO2_KG_PER_KM - c.METRO_CO2_KG_PER_PKM));
  const co2TwoWMetro = Math.max(0, twoWToMetroKm * (c.TWO_WHEELER_CO2_KG_PER_KM - c.METRO_CO2_KG_PER_PKM));
  const co2Errands = errandsKmAvoided * c.CAR_CO2_KG_PER_KM;
  const co2WalkCycle = walkCycleKm * c.TWO_WHEELER_CO2_KG_PER_KM;
  const co2PurifierEco =
    input.smart_purifier_eco_hours_per_week *
    c.PURIFIER_ECO_KWH_SAVED_PER_HOUR *
    c.GRID_CO2_KG_PER_KWH;

  const weeklyCo2 = round2(co2CarMetro + co2TwoWMetro + co2Errands + co2WalkCycle + co2PurifierEco);
  const monthlyCo2 = round2(weeklyCo2 * c.WEEKS_PER_MONTH);
  const annualCo2 = Math.round(weeklyCo2 * 52 * 10) / 10;

  const weeklyFuel = round2(
    (carToMetroKm + errandsKmAvoided) * c.CAR_LITERS_PER_KM +
      (twoWToMetroKm + walkCycleKm) * c.TWO_WHEELER_LITERS_PER_KM,
  );
  const monthlyFuel = round2(weeklyFuel * c.WEEKS_PER_MONTH);
  const monthlyFuelInr = Math.round(monthlyFuel * c.PETROL_PRICE_INR_PER_LITER);

  const weeklyTripsAvoided =
    input.solo_car_trips_replaced_with_metro_per_week +
    input.solo_two_wheeler_trips_replaced_per_week +
    input.errands_combined_per_week +
    input.short_trips_walked_or_cycled_per_week;

  const actionsAdopted = [
    input.solo_car_trips_replaced_with_metro_per_week,
    input.solo_two_wheeler_trips_replaced_per_week,
    input.errands_combined_per_week,
    input.short_trips_walked_or_cycled_per_week,
    input.reduced_incense_or_biomass_hours_per_week,
    input.smart_purifier_eco_hours_per_week,
  ].filter((v) => v > 0).length;

  const assumptions: CalculationAssumption[] = [
    {
      parameter: "Petrol passenger car emission factor",
      value: `${c.CAR_CO2_KG_PER_KM.toFixed(3)} kg CO₂/km (14 km/L)`,
      source_note: "Conservative Indian urban petrol passenger car benchmark (India GHG Program / ARAI).",
    },
    {
      parameter: "Two-wheeler emission factor",
      value: `${c.TWO_WHEELER_CO2_KG_PER_KM.toFixed(3)} kg CO₂/km (48 km/L)`,
      source_note: "Typical 110–125cc commuter scooter/motorcycle average.",
    },
    {
      parameter: "Urban Metro rail factor",
      value: `${c.METRO_CO2_KG_PER_PKM.toFixed(3)} kg CO₂/passenger-km`,
      source_note: "Grid-averaged urban electric rail intensity; varies by city renewable share.",
    },
    {
      parameter: "India electricity grid factor",
      value: `${c.GRID_CO2_KG_PER_KWH.toFixed(2)} kg CO₂/kWh`,
      source_note: "Central Electricity Authority (CEA) baseline reference for purifier eco-scheduling.",
    },
    {
      parameter: "Fuel price reference",
      value: `₹${c.PETROL_PRICE_INR_PER_LITER}/liter`,
      source_note: "Illustrative Indian urban petrol price; excludes maintenance/parking savings.",
    },
  ];

  return {
    weekly_co2_avoided_kg: weeklyCo2,
    monthly_co2_avoided_kg: monthlyCo2,
    annual_co2_avoided_kg: annualCo2,
    weekly_fuel_saved_liters: weeklyFuel,
    monthly_fuel_saved_liters: monthlyFuel,
    weekly_trips_avoided: weeklyTripsAvoided,
    sustainable_actions_adopted: actionsAdopted,
    estimated_monthly_fuel_cost_saved_inr: monthlyFuelInr,
    impact_breakdown: {
      car_to_metro_kg: round2(co2CarMetro),
      two_wheeler_to_metro_kg: round2(co2TwoWMetro),
      trip_combining_kg: round2(co2Errands),
      active_travel_kg: round2(co2WalkCycle),
      purifier_eco_mode_kg: round2(co2PurifierEco),
    },
    assumptions,
    methodology_note:
      "Estimates compare avoided tailpipe and electricity-grid CO₂ using fixed per-km and per-kWh factors. Reduced indoor incense/biomass hours improve indoor PM2.5 health exposure but are not converted into speculative carbon credits.",
  };
}
