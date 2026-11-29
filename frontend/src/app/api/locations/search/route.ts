import { z } from "zod";
import { searchIndianLocalities } from "@/server/airQuality";
import { apiJson, handleRouteError } from "@/server/http";

const QuerySchema = z.object({
  q: z.string().min(2).max(80),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const { q } = QuerySchema.parse({ q: url.searchParams.get("q") ?? "" });
    const data = await searchIndianLocalities(q);
    return apiJson(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
