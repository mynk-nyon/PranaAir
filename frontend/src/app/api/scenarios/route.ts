import { EVALUATOR_SCENARIOS } from "@/server/data";
import { apiJson } from "@/server/http";

export async function GET() {
  return apiJson(EVALUATOR_SCENARIOS);
}
