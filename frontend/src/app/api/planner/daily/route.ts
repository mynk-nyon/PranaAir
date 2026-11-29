import {
  apiJson,
  handleRouteError,
  PlannerBodySchema,
  resolvePlannerSnapshot,
} from "@/server/http";
import { buildDailyActionPlan } from "@/server/recommendations";

export async function POST(request: Request) {
  try {
    const body = PlannerBodySchema.parse(await request.json());
    const snapshot = await resolvePlannerSnapshot(body);
    return apiJson(buildDailyActionPlan(snapshot, body.profile));
  } catch (err) {
    return handleRouteError(err);
  }
}
