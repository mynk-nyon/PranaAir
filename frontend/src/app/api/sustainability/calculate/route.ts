import { z } from "zod";
import { calculateSustainabilityImpact } from "@/lib/sustainability";
import { apiJson, handleRouteError } from "@/server/http";

const BodySchema = z.object({
  solo_car_trips_replaced_with_metro_per_week: z.number().int().min(0).max(40).default(4),
  solo_two_wheeler_trips_replaced_per_week: z.number().int().min(0).max(40).default(2),
  errands_combined_per_week: z.number().int().min(0).max(30).default(2),
  short_trips_walked_or_cycled_per_week: z.number().int().min(0).max(40).default(3),
  average_trip_distance_km: z.number().min(0.5).max(100).default(10),
  short_errand_distance_km: z.number().min(0.2).max(20).default(2.5),
  reduced_incense_or_biomass_hours_per_week: z.number().min(0).max(70).default(5),
  smart_purifier_eco_hours_per_week: z.number().min(0).max(168).default(14),
});

export async function POST(request: Request) {
  try {
    const payload = BodySchema.parse(await request.json());
    return apiJson(calculateSustainabilityImpact(payload));
  } catch (err) {
    return handleRouteError(err);
  }
}
