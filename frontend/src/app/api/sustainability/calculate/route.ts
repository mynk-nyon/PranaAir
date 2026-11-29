import { calculateSustainabilityImpact } from "@/lib/sustainability";
import { apiJson, handleRouteError, SustainabilityInputSchema } from "@/server/http";

export async function POST(request: Request) {
  try {
    const payload = SustainabilityInputSchema.parse(await request.json());
    return apiJson(calculateSustainabilityImpact(payload));
  } catch (err) {
    return handleRouteError(err);
  }
}
