import { z } from "zod";
import {
  AirQualitySnapshotSchema,
  AssistantChatResponseSchema,
  CityPresetSchema,
  CommuteAdvisorResponseSchema,
  DailyActionPlanResponseSchema,
  EvaluatorScenarioSchema,
  ExplainImpactResponseSchema,
  IndoorAirGuideResponseSchema,
  LocationSearchResponseSchema,
  SystemStatusSchema,
  type AirQualitySnapshot,
  type AssistantChatResponse,
  type CityPreset,
  type CommuteAdvisorResponse,
  type DailyActionPlanResponse,
  type EvaluatorScenario,
  type ExplainImpactResponse,
  type HouseholdProfile,
  type IndoorAirGuideResponse,
  type LocationInfo,
  type LocationSearchResponse,
  type SustainabilityInput,
  type SustainabilityMetrics,
  type SystemStatus,
} from "@/types/prana";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

export class ApiRequestError extends Error {
  status: number;
  retryable: boolean;

  constructor(message: string, status = 500, retryable = true) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.retryable = retryable;
  }
}

async function fetchJson<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
  timeoutMs = 15000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      let detail = `Request failed with HTTP ${response.status}`;
      let retryable = response.status >= 500 || response.status === 429;
      try {
        const errBody = (await response.json()) as { detail?: string; retryable?: boolean };
        if (typeof errBody.detail === "string" && errBody.detail) {
          detail = errBody.detail;
        }
        if (typeof errBody.retryable === "boolean") {
          retryable = errBody.retryable;
        }
      } catch {
        // Ignore JSON parse errors on non-JSON error bodies
      }
      throw new ApiRequestError(detail, response.status, retryable);
    }

    const json: unknown = await response.json();
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new ApiRequestError(
        "Unexpected response schema received from PranaAir API.",
        502,
        true,
      );
    }
    return parsed.data;
  } catch (err: unknown) {
    if (err instanceof ApiRequestError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiRequestError(
        "Request timed out waiting for the PranaAir backend or environmental provider.",
        504,
        true,
      );
    }
    throw new ApiRequestError(
      "Unable to connect to the PranaAir backend API. Ensure the FastAPI server is running.",
      503,
      true,
    );
  } finally {
    clearTimeout(timer);
  }
}

export const pranaApi = {
  getSystemStatus(): Promise<SystemStatus> {
    return fetchJson("/api/status", SystemStatusSchema);
  },

  getCities(): Promise<CityPreset[]> {
    return fetchJson("/api/locations/cities", z.array(CityPresetSchema));
  },

  getScenarios(): Promise<EvaluatorScenario[]> {
    return fetchJson("/api/scenarios", z.array(EvaluatorScenarioSchema));
  },

  searchLocations(query: string): Promise<LocationSearchResponse> {
    const params = new URLSearchParams({ q: query });
    return fetchJson(`/api/locations/search?${params.toString()}`, LocationSearchResponseSchema);
  },

  getAirQuality(location: LocationInfo): Promise<AirQualitySnapshot> {
    const params = new URLSearchParams({
      lat: String(location.latitude),
      lon: String(location.longitude),
      name: location.name,
      city: location.city,
      state: location.state,
      timezone: location.timezone || "Asia/Kolkata",
      source: location.source,
    });
    return fetchJson(`/api/air-quality?${params.toString()}`, AirQualitySnapshotSchema);
  },

  getDailyPlan(
    location: LocationInfo,
    profile: HouseholdProfile,
    snapshot?: AirQualitySnapshot | null,
  ): Promise<DailyActionPlanResponse> {
    return fetchJson("/api/planner/daily", DailyActionPlanResponseSchema, {
      method: "POST",
      body: JSON.stringify({
        latitude: location.latitude,
        longitude: location.longitude,
        city: location.city,
        state: location.state,
        profile,
        air_quality_override: snapshot ?? null,
      }),
    });
  },

  getCommuteComparison(
    location: LocationInfo,
    profile: HouseholdProfile,
    oneWayDistanceKm: number,
    commuteDaysPerWeek = 5,
  ): Promise<CommuteAdvisorResponse> {
    return fetchJson("/api/commute/compare", CommuteAdvisorResponseSchema, {
      method: "POST",
      body: JSON.stringify({
        latitude: location.latitude,
        longitude: location.longitude,
        city: location.city,
        profile,
        one_way_distance_km: oneWayDistanceKm,
        commute_days_per_week: commuteDaysPerWeek,
      }),
    });
  },

  getIndoorGuide(
    location: LocationInfo,
    profile: HouseholdProfile,
    snapshot?: AirQualitySnapshot | null,
  ): Promise<IndoorAirGuideResponse> {
    return fetchJson("/api/indoor/guide", IndoorAirGuideResponseSchema, {
      method: "POST",
      body: JSON.stringify({
        latitude: location.latitude,
        longitude: location.longitude,
        city: location.city,
        state: location.state,
        profile,
        air_quality_override: snapshot ?? null,
      }),
    });
  },

  chatAssistant(payload: {
    message: string;
    location: LocationInfo;
    profile: HouseholdProfile;
    history: Array<{ role: "user" | "assistant"; content: string }>;
    sustainability_input?: SustainabilityInput;
  }): Promise<AssistantChatResponse> {
    return fetchJson(
      "/api/ai/chat",
      AssistantChatResponseSchema,
      {
        method: "POST",
        body: JSON.stringify({
          message: payload.message,
          latitude: payload.location.latitude,
          longitude: payload.location.longitude,
          city: payload.location.city,
          state: payload.location.state,
          profile: payload.profile,
          history: payload.history,
          sustainability_input: payload.sustainability_input ?? null,
        }),
      },
      22000,
    );
  },

  explainImpact(payload: {
    city: string;
    profile: HouseholdProfile;
    metrics: SustainabilityMetrics;
  }): Promise<ExplainImpactResponse> {
    return fetchJson(
      "/api/ai/explain-impact",
      ExplainImpactResponseSchema,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      22000,
    );
  },
};
