import { getAiStatus } from "@/server/aiAssistant";
import { apiJson } from "@/server/http";

export async function GET() {
  return apiJson({
    status: "operational",
    environmental_provider: "Open-Meteo Air Quality API",
    ai: getAiStatus(),
  });
}
