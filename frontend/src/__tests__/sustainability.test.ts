import { describe, expect, it } from "vitest";
import {
  calculateSustainabilityImpact,
  DEFAULT_SUSTAINABILITY_INPUT,
} from "@/lib/sustainability";

describe("Deterministic Sustainability TypeScript Engine", () => {
  it("computes accurate weekly and monthly CO2 and fuel savings for default inputs", () => {
    const metrics = calculateSustainabilityImpact(DEFAULT_SUSTAINABILITY_INPUT);
    // Car->Metro: 4 * 10 * (0.171 - 0.028) = 5.72
    // 2W->Metro: 2 * 10 * (0.045 - 0.028) = 0.34
    // Errands: 2 * 2.5 * 0.171 = 0.855
    // Walk/Cycle: 3 * 2.5 * 0.045 = 0.3375
    // Purifier Eco: 14 * 0.025 * 0.71 = 0.2485
    // Total = 7.501 -> 7.5
    expect(metrics.weekly_co2_avoided_kg).toBe(7.5);
    expect(metrics.monthly_co2_avoided_kg).toBe(32.48);
    expect(metrics.weekly_trips_avoided).toBe(11);
    expect(metrics.assumptions.length).toBeGreaterThanOrEqual(5);
  });

  it("returns zero savings when all action inputs are zero", () => {
    const zeroMetrics = calculateSustainabilityImpact({
      solo_car_trips_replaced_with_metro_per_week: 0,
      solo_two_wheeler_trips_replaced_per_week: 0,
      errands_combined_per_week: 0,
      short_trips_walked_or_cycled_per_week: 0,
      average_trip_distance_km: 10,
      short_errand_distance_km: 2,
      reduced_incense_or_biomass_hours_per_week: 0,
      smart_purifier_eco_hours_per_week: 0,
    });
    expect(zeroMetrics.weekly_co2_avoided_kg).toBe(0);
    expect(zeroMetrics.weekly_trips_avoided).toBe(0);
    expect(zeroMetrics.sustainable_actions_adopted).toBe(0);
  });
});
