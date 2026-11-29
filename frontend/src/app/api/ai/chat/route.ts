import { z } from "zod";
import { checkAiRateLimit, runChatAssistant } from "@/server/aiAssistant";
import {
  apiJson,
  getClientIp,
  handleRouteError,
  HouseholdProfileInputSchema,
} from "@/server/http";

const SustainabilityInputSchema = z.object({
  solo_car_trips_replaced_with_metro_per_week: z.number().int().min(0).max(40),
  solo_two_wheeler_trips_replaced_per_week: z.number().int().min(0).max(40),
  errands_combined_per_week: z.number().int().min(0).max(30),
  short_trips_walked_or_cycled_per_week: z.number().int().min(0).max(40),
  average_trip_distance_km: z.number().min(0.5).max(100),
  short_errand_distance_km: z.number().min(0.2).max(20),
  reduced_incense_or_biomass_hours_per_week: z.number().min(0).max(70),
  smart_purifier_eco_hours_per_week: z.number().min(0).max(168),
});

const BodySchema = z.object({
  message: z.string().min(1).max(1200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  city: z.string().min(1).max(100),
  state: z.string().max(100).default(""),
  profile: HouseholdProfileInputSchema,
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(2000),
      }),
    )
    .max(8)
    .default([]),
  sustainability_input: SustainabilityInputSchema.nullable().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkAiRateLimit(ip);
  if (!rate.allowed) {
    return apiJson(
      { detail: `AI endpoint rate limit exceeded. Please retry in ${rate.retryAfter} seconds.` },
      429,
      { "Retry-After": String(rate.retryAfter) },
    );
  }

  try {
    const body = BodySchema.parse(await request.json());
    const res = await runChatAssistant(body);
    return apiJson(res);
  } catch (err) {
    return handleRouteError(err);
  }
}
