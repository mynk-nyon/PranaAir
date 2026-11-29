import { z } from "zod";
import { runChatAssistant } from "@/server/aiAssistant";
import {
  apiJson,
  HouseholdProfileInputSchema,
  SustainabilityInputSchema,
  withAiRateLimit,
} from "@/server/http";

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
  return withAiRateLimit(request, async () => {
    const body = BodySchema.parse(await request.json());
    return apiJson(await runChatAssistant(body));
  });
}
