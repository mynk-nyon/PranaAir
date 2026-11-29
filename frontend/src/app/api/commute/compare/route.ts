import { z } from "zod";
import { fetchLiveAirQuality } from "@/server/airQuality";
import { apiJson, handleRouteError, HouseholdProfileInputSchema } from "@/server/http";
import { buildCommuteComparison } from "@/server/recommendations";

const BodySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  city: z.string().min(1).max(100),
  profile: HouseholdProfileInputSchema,
  one_way_distance_km: z.number().min(0.5).max(150).default(12),
  commute_days_per_week: z.number().int().min(1).max(7).default(5),
});

export async function POST(request: Request) {
  try {
    const body = BodySchema.parse(await request.json());
    const snapshot = await fetchLiveAirQuality({
      name: body.city,
      city: body.city,
      state: "",
      country: "India",
      latitude: body.latitude,
      longitude: body.longitude,
      timezone: "Asia/Kolkata",
      source: "preset",
    });
    return apiJson(buildCommuteComparison(snapshot, body.one_way_distance_km));
  } catch (err) {
    return handleRouteError(err);
  }
}
