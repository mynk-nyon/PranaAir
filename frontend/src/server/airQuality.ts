import { z } from "zod";
import { CURATED_INDIAN_CITIES } from "@/server/data";
import type {
  AQIIndexReading,
  AirQualitySnapshot,
  DailyForecastSummary,
  HourlyPoint,
  LocationInfo,
  LocationSearchResponse,
  PollutantReading,
  SeverityLevel,
} from "@/types/prana";

const OPEN_METEO_AQ_URL =
  process.env.OPEN_METEO_AQ_URL || "https://air-quality-api.open-meteo.com/v1/air-quality";
const OPEN_METEO_GEOCODING_URL =
  process.env.OPEN_METEO_GEOCODING_URL || "https://geocoding-api.open-meteo.com/v1/search";

export class UpstreamEnvironmentalError extends Error {
  status: number;
  retryable: boolean;

  constructor(message: string, status = 502, retryable = true) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

const OpenMeteoPayloadSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().default("Asia/Kolkata"),
  current_units: z.record(z.string(), z.string()).default({}),
  current: z.object({
    time: z.string(),
    pm10: z.number().nullable().optional(),
    pm2_5: z.number().nullable().optional(),
    carbon_monoxide: z.number().nullable().optional(),
    nitrogen_dioxide: z.number().nullable().optional(),
    sulphur_dioxide: z.number().nullable().optional(),
    ozone: z.number().nullable().optional(),
    european_aqi: z.number().nullable().optional(),
    us_aqi: z.number().nullable().optional(),
  }),
  hourly: z
    .object({
      time: z.array(z.string()).default([]),
      pm10: z.array(z.number().nullable()).default([]),
      pm2_5: z.array(z.number().nullable()).default([]),
      nitrogen_dioxide: z.array(z.number().nullable()).default([]),
      ozone: z.array(z.number().nullable()).default([]),
      european_aqi: z.array(z.number().nullable()).default([]),
      us_aqi: z.array(z.number().nullable()).default([]),
    })
    .default({
      time: [],
      pm10: [],
      pm2_5: [],
      nitrogen_dioxide: [],
      ozone: [],
      european_aqi: [],
      us_aqi: [],
    }),
});

const GeocodingSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().default("India"),
        admin1: z.string().default(""),
        admin2: z.string().default(""),
        timezone: z.string().default("Asia/Kolkata"),
      }),
    )
    .default([]),
});

const POLLUTANT_META: Record<
  PollutantReading["code"],
  { name: string; who: number; cpcb: number; apiKey: keyof z.infer<typeof OpenMeteoPayloadSchema>["current"] }
> = {
  pm2_5: { name: "Fine Particulate Matter (PM2.5)", who: 15, cpcb: 60, apiKey: "pm2_5" },
  pm10: { name: "Coarse Particulate Matter (PM10)", who: 45, cpcb: 100, apiKey: "pm10" },
  no2: { name: "Nitrogen Dioxide (NO₂)", who: 25, cpcb: 80, apiKey: "nitrogen_dioxide" },
  o3: { name: "Ground-Level Ozone (O₃)", who: 100, cpcb: 100, apiKey: "ozone" },
  so2: { name: "Sulphur Dioxide (SO₂)", who: 40, cpcb: 80, apiKey: "sulphur_dioxide" },
  co: { name: "Carbon Monoxide (CO)", who: 4000, cpcb: 2000, apiKey: "carbon_monoxide" },
};

const US_AQI_BANDS: Array<[number, string, SeverityLevel, string, string]> = [
  [50, "Good", "good", "Minimal risk for most individuals; normal outdoor activity and cross-ventilation are appropriate.", "emerald"],
  [100, "Moderate", "moderate", "Acceptable air quality; unusually sensitive individuals should watch for mild respiratory irritation.", "teal"],
  [150, "Unhealthy for Sensitive Groups", "sensitive", "Children, senior citizens, and people with asthma or heart conditions should shorten vigorous outdoor exertion.", "amber"],
  [200, "Unhealthy", "unhealthy", "Everyone may experience respiratory discomfort; shift strenuous workouts indoors and prefer enclosed transit.", "orange"],
  [300, "Very Unhealthy", "very_unhealthy", "Health alert: elevated respiratory and cardiovascular risk across all groups; use N95 protection outdoors and run HEPA filtration indoors.", "rose"],
  [500, "Hazardous", "hazardous", "Severe air pollution emergency: avoid non-essential outdoor exposure, seal drafts, and run continuous indoor air purification.", "purple"],
];

const EAQI_BANDS: Array<[number, string, SeverityLevel, string, string]> = [
  [20, "Good", "good", "Low background pollution under the European Air Quality Index.", "emerald"],
  [40, "Fair", "moderate", "Generally acceptable air quality; low risk for the general public.", "teal"],
  [60, "Moderate", "sensitive", "Moderate pollution; sensitive groups should monitor prolonged outdoor exertion.", "amber"],
  [80, "Poor", "unhealthy", "Poor air quality; reduce prolonged outdoor exertion and limit road-corridor exposure.", "orange"],
  [100, "Very Poor", "very_unhealthy", "Very poor air quality; keep outdoor exertion minimal and prioritize clean indoor air.", "rose"],
  [500, "Extremely Poor", "hazardous", "Extremely poor air quality; stay indoors with filtration where possible and wear a tight-fitting N95 outdoors.", "purple"],
];

function classifyUsAqi(value: number | null | undefined): AQIIndexReading {
  if (value === null || value === undefined) {
    return {
      standard: "US EPA AQI",
      scale_range: "0–500",
      value: null,
      category: "Unavailable",
      severity_level: "unknown",
      health_implication: "US EPA AQI was not returned by the upstream provider for this timestamp.",
      color_token: "slate",
      status: "unavailable",
    };
  }
  const rounded = Math.round(value);
  for (const [upper, category, severity, implication, color] of US_AQI_BANDS) {
    if (rounded <= upper) {
      return {
        standard: "US EPA AQI",
        scale_range: "0–500",
        value: rounded,
        category,
        severity_level: severity,
        health_implication: implication,
        color_token: color,
        status: "available",
      };
    }
  }
  return {
    standard: "US EPA AQI",
    scale_range: "0–500",
    value: rounded,
    category: "Hazardous (Beyond 500)",
    severity_level: "hazardous",
    health_implication: US_AQI_BANDS[US_AQI_BANDS.length - 1][3],
    color_token: "purple",
    status: "available",
  };
}

function classifyEuropeanAqi(value: number | null | undefined): AQIIndexReading {
  if (value === null || value === undefined) {
    return {
      standard: "European AQI (EAQI)",
      scale_range: "0–100+ (6-band scale)",
      value: null,
      category: "Unavailable",
      severity_level: "unknown",
      health_implication: "European AQI was not returned by the upstream provider for this timestamp.",
      color_token: "slate",
      status: "unavailable",
    };
  }
  const rounded = Math.round(value);
  for (const [upper, category, severity, implication, color] of EAQI_BANDS) {
    if (rounded <= upper) {
      return {
        standard: "European AQI (EAQI)",
        scale_range: "0–100+ (6-band scale)",
        value: rounded,
        category,
        severity_level: severity,
        health_implication: implication,
        color_token: color,
        status: "available",
      };
    }
  }
  return {
    standard: "European AQI (EAQI)",
    scale_range: "0–100+ (6-band scale)",
    value: rounded,
    category: "Extremely Poor",
    severity_level: "hazardous",
    health_implication: EAQI_BANDS[EAQI_BANDS.length - 1][3],
    color_token: "purple",
    status: "available",
  };
}

function formatHourLabel(iso: string): string {
  const [datePart, timePart] = iso.split("T");
  if (!datePart || !timePart) return iso.slice(-5);
  const dt = new Date(`${datePart}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return `${datePart} ${timePart.slice(0, 5)}`;
  const month = dt.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  return `${datePart.slice(8, 10)} ${month} ${timePart.slice(0, 5)}`;
}

function findWindowSummary(upcoming: HourlyPoint[], findLowest: boolean): string | null {
  const candidates = upcoming.slice(0, 24).filter((pt) => pt.pm2_5 !== null);
  if (candidates.length < 3) return null;

  let bestScore: number | null = null;
  let bestSlice: HourlyPoint[] | null = null;

  for (let i = 0; i <= candidates.length - 3; i += 1) {
    const win = candidates.slice(i, i + 3);
    const avg = win.reduce((acc, p) => acc + (p.pm2_5 ?? 0), 0) / 3;
    if (
      bestScore === null ||
      (findLowest && avg < bestScore) ||
      (!findLowest && avg > bestScore)
    ) {
      bestScore = avg;
      bestSlice = win;
    }
  }
  if (!bestSlice || bestScore === null) return null;
  const startClock = bestSlice[0].timestamp.split("T")[1]?.slice(0, 5) ?? bestSlice[0].hour_label;
  const endClock = bestSlice[2].timestamp.split("T")[1]?.slice(0, 5) ?? bestSlice[2].hour_label;
  return `${startClock}–${endClock} (forecast avg PM2.5 ≈ ${bestScore.toFixed(1)} μg/m³)`;
}

function summarizeDailyForecasts(points: HourlyPoint[]): DailyForecastSummary[] {
  const grouped = new Map<string, HourlyPoint[]>();
  for (const pt of points) {
    if (pt.is_forecast && pt.timestamp.includes("T")) {
      const dateStr = pt.timestamp.split("T")[0];
      const arr = grouped.get(dateStr) ?? [];
      arr.push(pt);
      grouped.set(dateStr, arr);
    }
  }

  const summaries: DailyForecastSummary[] = [];
  for (const dateStr of Array.from(grouped.keys()).sort().slice(0, 3)) {
    const pts = grouped.get(dateStr) ?? [];
    const pmVals = pts.map((p) => p.pm2_5).filter((v): v is number => v !== null);
    const aqiVals = pts.map((p) => p.us_aqi).filter((v): v is number => v !== null);

    const avgPm = pmVals.length ? Math.round((pmVals.reduce((a, b) => a + b, 0) / pmVals.length) * 10) / 10 : null;
    const maxPm = pmVals.length ? Math.round(Math.max(...pmVals) * 10) / 10 : null;
    const minPm = pmVals.length ? Math.round(Math.min(...pmVals) * 10) / 10 : null;
    const maxAqi = aqiVals.length ? Math.round(Math.max(...aqiVals)) : null;

    let advisory = "Severe smog forecast; minimize outdoor exposure, use N95 masks, and run indoor filtration.";
    if (maxAqi === null) {
      advisory = "Forecast AQI unavailable for this day; check hourly PM2.5 readings.";
    } else if (maxAqi <= 100) {
      advisory = "Generally manageable air quality; outdoor routines viable during cleanest window.";
    } else if (maxAqi <= 150) {
      advisory = "Sensitive groups should schedule outdoor errands inside the cleanest midday window.";
    } else if (maxAqi <= 200) {
      advisory = "Unhealthy peak hours expected; shift workouts indoors and prefer enclosed transit.";
    }

    const dt = new Date(`${dateStr}T00:00:00Z`);
    const dayLabel = Number.isNaN(dt.getTime())
      ? dateStr
      : dt.toLocaleDateString("en-US", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" });

    summaries.push({
      date: dateStr,
      day_label: dayLabel,
      avg_pm2_5: avgPm,
      max_pm2_5: maxPm,
      min_pm2_5: minPm,
      max_us_aqi: maxAqi,
      best_window: findWindowSummary(pts, true),
      advisory,
    });
  }
  return summaries;
}

export async function fetchLiveAirQuality(location: LocationInfo): Promise<AirQualitySnapshot> {
  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    current: "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi",
    hourly: "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi",
    timezone: location.timezone || "Asia/Kolkata",
    forecast_days: "3",
    past_days: "1",
  });

  let response: Response;
  try {
    response = await fetch(`${OPEN_METEO_AQ_URL}?${params.toString()}`, {
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new UpstreamEnvironmentalError(
        "Environmental data provider timed out while retrieving live air quality readings.",
        504,
      );
    }
    throw new UpstreamEnvironmentalError(
      "Unable to reach the live environmental data service. Please retry shortly.",
      502,
    );
  }

  if (response.status === 429) {
    throw new UpstreamEnvironmentalError(
      "Environmental data provider rate limit reached. Please wait a moment and retry.",
      429,
    );
  }
  if (!response.ok) {
    throw new UpstreamEnvironmentalError(
      `Environmental data provider returned HTTP ${response.status}.`,
      502,
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new UpstreamEnvironmentalError("Received non-JSON data from the environmental provider.", 502);
  }

  const parsed = OpenMeteoPayloadSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new UpstreamEnvironmentalError("Received malformed data from the environmental provider.", 502);
  }

  const payload = parsed.data;
  const current = payload.current;
  const units = payload.current_units;

  const pollutants: PollutantReading[] = (Object.keys(POLLUTANT_META) as Array<PollutantReading["code"]>).map(
    (code) => {
      const meta = POLLUTANT_META[code];
      const rawVal = current[meta.apiKey];
      const numVal = typeof rawVal === "number" ? Math.round(rawVal * 10) / 10 : null;
      const unit = units[String(meta.apiKey)] ?? "μg/m³";
      return {
        code,
        name: meta.name,
        value: numVal,
        unit,
        status: numVal !== null ? "available" : "unavailable",
        who_24h_guideline: meta.who,
        cpcb_24h_standard: meta.cpcb,
        exceeds_who_guideline: numVal !== null ? numVal > meta.who : null,
        exceeds_cpcb_standard: numVal !== null ? numVal > meta.cpcb : null,
      };
    },
  );

  const usAqi = classifyUsAqi(current.us_aqi);
  const eaqi = classifyEuropeanAqi(current.european_aqi);
  const primaryAqi = usAqi.status === "available" ? usAqi : eaqi;
  const secondaryAqi = primaryAqi.standard === "US EPA AQI" ? eaqi : null;

  const hourly = payload.hourly;
  const allHourly: HourlyPoint[] = hourly.time.map((ts, idx) => ({
    timestamp: ts,
    hour_label: formatHourLabel(ts),
    is_forecast: ts > current.time,
    pm2_5: hourly.pm2_5[idx] ?? null,
    pm10: hourly.pm10[idx] ?? null,
    no2: hourly.nitrogen_dioxide[idx] ?? null,
    o3: hourly.ozone[idx] ?? null,
    us_aqi: hourly.us_aqi[idx] !== null && hourly.us_aqi[idx] !== undefined ? Math.round(hourly.us_aqi[idx] as number) : null,
    european_aqi: hourly.european_aqi[idx] !== null && hourly.european_aqi[idx] !== undefined ? Math.round(hourly.european_aqi[idx] as number) : null,
  }));

  const pastOrCurrent = allHourly.filter((p) => !p.is_forecast).slice(-12);
  const upcoming = allHourly.filter((p) => p.is_forecast).slice(0, 36);

  return {
    location,
    source: {
      provider_name: "Open-Meteo Air Quality API",
      model_or_network: "CAMS Global & Regional Atmospheric Composition Model",
      observation_type: "modelled_hourly_current",
      fetched_at_utc: new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00"),
      observation_time_local: current.time,
      timezone: payload.timezone,
      documentation_url: "https://open-meteo.com/en/docs/air-quality-api",
    },
    primary_aqi: primaryAqi,
    secondary_aqi: secondaryAqi,
    pollutants,
    hourly_trend: [...pastOrCurrent, ...upcoming],
    daily_forecasts: summarizeDailyForecasts(allHourly),
    cleanest_upcoming_window: findWindowSummary(upcoming, true),
    peak_pollution_window: findWindowSummary(upcoming, false),
    data_notes: [
      "Current and hourly values come from Open-Meteo's regional/CAMS atmospheric model (not a street-level regulatory monitor).",
      "Pollutant concentrations (μg/m³) are reported separately from AQI indices (US EPA AQI 0–500 and European EAQI).",
      "Timestamps <= current observation time reflect past/current model hours; future timestamps are explicitly marked as forecasts.",
    ],
  };
}

export async function searchIndianLocalities(query: string): Promise<LocationSearchResponse> {
  const cleaned = query.trim();
  if (cleaned.length < 2) {
    return { query: cleaned, results: [], provider: "Open-Meteo Geocoding API (India)" };
  }

  const lowered = cleaned.toLowerCase();
  const presetMatches: LocationInfo[] = CURATED_INDIAN_CITIES.filter(
    (c) => c.city.toLowerCase().includes(lowered) || c.name.toLowerCase().includes(lowered),
  ).map((c) => ({
    name: c.name,
    city: c.city,
    state: c.state,
    country: c.country,
    latitude: c.latitude,
    longitude: c.longitude,
    timezone: c.timezone,
    source: "preset",
  }));

  const geocoded: LocationInfo[] = [];
  try {
    const params = new URLSearchParams({
      name: cleaned,
      count: "8",
      language: "en",
      format: "json",
      countryCode: "IN",
    });
    const resp = await fetch(`${OPEN_METEO_GEOCODING_URL}?${params.toString()}`, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (resp.ok) {
      const parsed = GeocodingSchema.safeParse(await resp.json());
      if (parsed.success) {
        for (const item of parsed.data.results) {
          const parts = Array.from(new Set([item.name, item.admin2, item.admin1].filter(Boolean)));
          geocoded.push({
            name: parts.join(", "),
            city: item.admin2 || item.name,
            state: item.admin1,
            country: item.country,
            latitude: item.latitude,
            longitude: item.longitude,
            timezone: item.timezone || "Asia/Kolkata",
            source: "geocoding",
          });
        }
      }
    }
  } catch {
    // Graceful fallback to preset matches if geocoding times out
  }

  const combined = [...geocoded];
  for (const preset of presetMatches) {
    const close = combined.some(
      (g) => Math.abs(g.latitude - preset.latitude) < 0.05 && Math.abs(g.longitude - preset.longitude) < 0.05,
    );
    if (!close) combined.push(preset);
  }

  return {
    query: cleaned,
    results: combined.slice(0, 8),
    provider: "Open-Meteo Geocoding API (India)",
  };
}
