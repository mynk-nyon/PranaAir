import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAiRateLimit } from "@/server/aiAssistant";
import { fetchLiveAirQuality, UpstreamEnvironmentalError } from "@/server/airQuality";
import { AirQualitySnapshotSchema } from "@/types/prana";

export const HouseholdProfileInputSchema = z.object({
  profile_type: z
    .enum([
      "daily_commuter",
      "working_parent",
      "family_young_children",
      "senior_citizen",
      "outdoor_athlete",
      "student",
      "general_household",
    ])
    .default("general_household"),
  commute_method: z
    .enum([
      "solo_car",
      "solo_two_wheeler",
      "metro_rail",
      "public_bus",
      "carpool",
      "walk_cycle",
      "remote_hybrid",
    ])
    .default("metro_rail"),
  work_schedule: z.string().min(3).max(60).default("09:00 - 18:00"),
  outdoor_frequency: z.enum(["minimal", "moderate", "daily_active"]).default("moderate"),
  has_air_purifier: z.boolean().default(false),
  household_size: z.number().int().min(1).max(20).default(3),
  commute_distance_km_one_way: z.number().min(0).max(150).default(12),
  budget_preference: z.enum(["low_cost", "balanced", "comprehensive"]).default("balanced"),
  notes: z.string().max(300).default(""),
});

export const PlannerBodySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  city: z.string().min(1).max(100),
  state: z.string().max(100).default(""),
  profile: HouseholdProfileInputSchema,
  air_quality_override: AirQualitySnapshotSchema.nullable().optional(),
});

export const SustainabilityInputSchema = z.object({
  solo_car_trips_replaced_with_metro_per_week: z.number().int().min(0).max(40).default(4),
  solo_two_wheeler_trips_replaced_per_week: z.number().int().min(0).max(40).default(2),
  errands_combined_per_week: z.number().int().min(0).max(30).default(2),
  short_trips_walked_or_cycled_per_week: z.number().int().min(0).max(40).default(3),
  average_trip_distance_km: z.number().min(0.5).max(100).default(10),
  short_errand_distance_km: z.number().min(0.2).max(20).default(2.5),
  reduced_incense_or_biomass_hours_per_week: z.number().min(0).max(70).default(5),
  smart_purifier_eco_hours_per_week: z.number().min(0).max(168).default(14),
});

export function apiJson(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return NextResponse.json(data, {
    status,
    headers: {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": "no-store",
      ...(extraHeaders ?? {}),
    },
  });
}

export function handleRouteError(err: unknown) {
  if (err instanceof UpstreamEnvironmentalError) {
    return apiJson(
      { detail: err.message, error_code: "upstream_error", retryable: err.retryable },
      err.status,
    );
  }
  if (err instanceof z.ZodError) {
    return apiJson({ detail: "Invalid request parameters.", issues: err.issues }, 422);
  }
  return apiJson({ detail: "Internal server error.", retryable: true }, 500);
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const nf = request.headers.get("x-nf-client-connection-ip");
  if (nf) return nf.trim();
  return "unknown";
}

export async function resolvePlannerSnapshot(body: z.infer<typeof PlannerBodySchema>) {
  if (body.air_quality_override) return body.air_quality_override;
  return fetchLiveAirQuality({
    name: body.city,
    city: body.city,
    state: body.state,
    country: "India",
    latitude: body.latitude,
    longitude: body.longitude,
    timezone: "Asia/Kolkata",
    source: "preset",
  });
}

export async function withAiRateLimit(
  request: Request,
  handler: () => Promise<Response>,
): Promise<Response> {
  const rate = checkAiRateLimit(getClientIp(request));
  if (!rate.allowed) {
    return apiJson(
      { detail: `AI endpoint rate limit exceeded. Please retry in ${rate.retryAfter} seconds.` },
      429,
      { "Retry-After": String(rate.retryAfter) },
    );
  }
  try {
    return await handler();
  } catch (err) {
    return handleRouteError(err);
  }
}
