import { apiJson } from "@/server/http";

export async function GET() {
  return apiJson({
    status: "ok",
    service: "PranaAir Environmental Intelligence API",
    version: "1.0.0",
  });
}
