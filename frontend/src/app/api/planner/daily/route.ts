import { z } from "zod";
import { fetchLiveAirQuality } from "@/server/airQuality";
import { apiJson, handleRouteError, HouseholdProfileInputSchema } from "@/server/http";
import { buildDailyActionPlan } from "@/server/recommendations";
import { AirQualitySnapshotSchema } from "@/types/prana";

const BodySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  city: z.string().min(1).max(100),
  state: z.string().max(100).default(""),
  profile: HouseholdProfileInputSchema,
  air_quality_override: AirQualitySnapshotSchema.nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const body = BodySchema.parse(await request.json());
    const snapshot =
      body.air_quality_override ??
      (await fetchLiveAirQuality({
        name: body.city,
        city: body.city,
        state: body.state,
        country: "India",
        latitude: body.latitude,
        longitude: body.longitude,
        timezone: "Asia/Kolkata",
        source: "preset",
      }));
    return apiJson(buildDailyActionPlan(snapshot, body.profile));
  } catch (err) {
    return handleRouteError(err);
  }
}
