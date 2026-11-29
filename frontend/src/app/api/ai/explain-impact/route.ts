import { z } from "zod";
import { checkAiRateLimit, runExplainImpact } from "@/server/aiAssistant";
import {
  apiJson,
  getClientIp,
  handleRouteError,
  HouseholdProfileInputSchema,
} from "@/server/http";

const BodySchema = z.object({
  city: z.string().min(1).max(100),
  profile: HouseholdProfileInputSchema,
  metrics: z.object({
    weekly_co2_avoided_kg: z.number(),
    monthly_co2_avoided_kg: z.number(),
    annual_co2_avoided_kg: z.number(),
    weekly_fuel_saved_liters: z.number(),
    monthly_fuel_saved_liters: z.number(),
    weekly_trips_avoided: z.number().int(),
    sustainable_actions_adopted: z.number().int(),
    estimated_monthly_fuel_cost_saved_inr: z.number(),
    impact_breakdown: z.record(z.string(), z.number()),
    assumptions: z.array(
      z.object({
        parameter: z.string(),
        value: z.string(),
        source_note: z.string(),
      }),
    ),
    methodology_note: z.string(),
  }),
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
    const res = await runExplainImpact(body);
    return apiJson(res);
  } catch (err) {
    return handleRouteError(err);
  }
}
