import { z } from "zod";
import { runExplainImpact } from "@/server/aiAssistant";
import { apiJson, HouseholdProfileInputSchema, withAiRateLimit } from "@/server/http";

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
  return withAiRateLimit(request, async () => {
    const body = BodySchema.parse(await request.json());
    return apiJson(await runExplainImpact(body));
  });
}
