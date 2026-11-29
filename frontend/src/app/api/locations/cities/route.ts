import { CURATED_INDIAN_CITIES } from "@/server/data";
import { apiJson } from "@/server/http";

export async function GET() {
  return apiJson(CURATED_INDIAN_CITIES);
}
