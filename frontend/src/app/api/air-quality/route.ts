import { z } from "zod";
import { fetchLiveAirQuality } from "@/server/airQuality";
import { apiJson, handleRouteError } from "@/server/http";
import { LocationSourceSchema } from "@/types/prana";

const ParamsSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  name: z.string().min(1).max(120).default("Selected Location"),
  city: z.string().min(1).max(100).default("Selected City"),
  state: z.string().max(100).default(""),
  timezone: z.string().max(64).default("Asia/Kolkata"),
  source: LocationSourceSchema.default("preset"),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = ParamsSchema.parse({
      lat: url.searchParams.get("lat"),
      lon: url.searchParams.get("lon"),
      name: url.searchParams.get("name") || "Selected Location",
      city: url.searchParams.get("city") || "Selected City",
      state: url.searchParams.get("state") || "",
      timezone: url.searchParams.get("timezone") || "Asia/Kolkata",
      source: url.searchParams.get("source") || "preset",
    });

    const snapshot = await fetchLiveAirQuality({
      name: parsed.name,
      city: parsed.city,
      state: parsed.state,
      country: "India",
      latitude: parsed.lat,
      longitude: parsed.lon,
      timezone: parsed.timezone,
      source: parsed.source,
    });
    return apiJson(snapshot);
  } catch (err) {
    return handleRouteError(err);
  }
}
