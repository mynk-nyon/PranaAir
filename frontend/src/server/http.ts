import { NextResponse } from "next/server";
import { z } from "zod";
import { UpstreamEnvironmentalError } from "@/server/airQuality";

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
