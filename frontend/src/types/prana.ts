import { z } from "zod";

export type NavSection =
  | "overview"
  | "air-quality"
  | "daily-planner"
  | "smart-commute"
  | "indoor-air"
  | "sustainability"
  | "ai-assistant"
  | "settings";

export const LocationSourceSchema = z.enum(["preset", "geocoding", "browser_geolocation"]);

export const LocationInfoSchema = z.object({
  name: z.string(),
  city: z.string(),
  state: z.string(),
  country: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string(),
  source: LocationSourceSchema,
});
export type LocationInfo = z.infer<typeof LocationInfoSchema>;

export const CityPresetSchema = LocationInfoSchema.extend({
  id: z.string(),
  region_note: z.string(),
  population_context: z.string(),
});
export type CityPreset = z.infer<typeof CityPresetSchema>;

export const LocationSearchResponseSchema = z.object({
  query: z.string(),
  results: z.array(LocationInfoSchema),
  provider: z.string(),
});
export type LocationSearchResponse = z.infer<typeof LocationSearchResponseSchema>;

export const SeverityLevelSchema = z.enum([
  "good",
  "moderate",
  "sensitive",
  "unhealthy",
  "very_unhealthy",
  "hazardous",
  "unknown",
]);
export type SeverityLevel = z.infer<typeof SeverityLevelSchema>;

export const PollutantReadingSchema = z.object({
  code: z.enum(["pm2_5", "pm10", "no2", "o3", "so2", "co"]),
  name: z.string(),
  value: z.number().nullable(),
  unit: z.string(),
  status: z.enum(["available", "unavailable"]),
  who_24h_guideline: z.number().nullable(),
  cpcb_24h_standard: z.number().nullable(),
  exceeds_who_guideline: z.boolean().nullable(),
  exceeds_cpcb_standard: z.boolean().nullable(),
});
export type PollutantReading = z.infer<typeof PollutantReadingSchema>;

export const AQIIndexReadingSchema = z.object({
  standard: z.enum(["US EPA AQI", "European AQI (EAQI)"]),
  scale_range: z.string(),
  value: z.number().nullable(),
  category: z.string(),
  severity_level: SeverityLevelSchema,
  health_implication: z.string(),
  color_token: z.string(),
  status: z.enum(["available", "unavailable"]),
});
export type AQIIndexReading = z.infer<typeof AQIIndexReadingSchema>;

export const HourlyPointSchema = z.object({
  timestamp: z.string(),
  hour_label: z.string(),
  is_forecast: z.boolean(),
  pm2_5: z.number().nullable(),
  pm10: z.number().nullable(),
  no2: z.number().nullable(),
  o3: z.number().nullable(),
  us_aqi: z.number().nullable(),
  european_aqi: z.number().nullable(),
});
export type HourlyPoint = z.infer<typeof HourlyPointSchema>;

export const DailyForecastSummarySchema = z.object({
  date: z.string(),
  day_label: z.string(),
  avg_pm2_5: z.number().nullable(),
  max_pm2_5: z.number().nullable(),
  min_pm2_5: z.number().nullable(),
  max_us_aqi: z.number().nullable(),
  best_window: z.string().nullable(),
  advisory: z.string(),
});
export type DailyForecastSummary = z.infer<typeof DailyForecastSummarySchema>;

export const SourceAttributionSchema = z.object({
  provider_name: z.string(),
  model_or_network: z.string(),
  observation_type: z.enum(["modelled_hourly_current", "station_observation"]),
  fetched_at_utc: z.string(),
  observation_time_local: z.string(),
  timezone: z.string(),
  documentation_url: z.string(),
});

export const AirQualitySnapshotSchema = z.object({
  location: LocationInfoSchema,
  source: SourceAttributionSchema,
  primary_aqi: AQIIndexReadingSchema,
  secondary_aqi: AQIIndexReadingSchema.nullable(),
  pollutants: z.array(PollutantReadingSchema),
  hourly_trend: z.array(HourlyPointSchema),
  daily_forecasts: z.array(DailyForecastSummarySchema),
  cleanest_upcoming_window: z.string().nullable(),
  peak_pollution_window: z.string().nullable(),
  data_notes: z.array(z.string()),
});
export type AirQualitySnapshot = z.infer<typeof AirQualitySnapshotSchema>;

export type ProfileType =
  | "daily_commuter"
  | "working_parent"
  | "family_young_children"
  | "senior_citizen"
  | "outdoor_athlete"
  | "student"
  | "general_household";

export type CommuteMethod =
  | "solo_car"
  | "solo_two_wheeler"
  | "metro_rail"
  | "public_bus"
  | "carpool"
  | "walk_cycle"
  | "remote_hybrid";

export type OutdoorFrequency = "minimal" | "moderate" | "daily_active";

export interface HouseholdProfile {
  profile_type: ProfileType;
  commute_method: CommuteMethod;
  work_schedule: string;
  outdoor_frequency: OutdoorFrequency;
  has_air_purifier: boolean;
  household_size: number;
  commute_distance_km_one_way: number;
  budget_preference: "low_cost" | "balanced" | "comprehensive";
  notes: string;
}

export const EvaluatorScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  highlight_pillar: z.string(),
  location: LocationInfoSchema,
  profile: z.object({
    profile_type: z.enum([
      "daily_commuter",
      "working_parent",
      "family_young_children",
      "senior_citizen",
      "outdoor_athlete",
      "student",
      "general_household",
    ]),
    commute_method: z.enum([
      "solo_car",
      "solo_two_wheeler",
      "metro_rail",
      "public_bus",
      "carpool",
      "walk_cycle",
      "remote_hybrid",
    ]),
    work_schedule: z.string(),
    outdoor_frequency: z.enum(["minimal", "moderate", "daily_active"]),
    has_air_purifier: z.boolean(),
    household_size: z.number(),
    commute_distance_km_one_way: z.number(),
    budget_preference: z.enum(["low_cost", "balanced", "comprehensive"]),
    notes: z.string(),
  }),
});
export type EvaluatorScenario = z.infer<typeof EvaluatorScenarioSchema>;

export const ActionRecommendationItemSchema = z.object({
  pillar: z.enum([
    "Low-Emission Daily Routines",
    "Indoor Air Quality Optimization",
    "Sustainable Alternatives & Impact",
  ]),
  title: z.string(),
  recommended_action: z.string(),
  reason: z.string(),
  supporting_data: z.string(),
  expected_benefit: z.string(),
  limitations_or_uncertainty: z.string(),
  priority: z.enum(["high", "medium", "low"]),
});

export const TimeBlockPlanSchema = z.object({
  period: z.enum(["morning", "afternoon", "evening"]),
  label: z.string(),
  time_window: z.string(),
  window_outlook: z.string(),
  estimated_pm2_5_range: z.string().nullable(),
  recommendations: z.array(ActionRecommendationItemSchema),
});

export const DailyActionPlanResponseSchema = z.object({
  city: z.string(),
  profile_type: z.string(),
  generated_at_utc: z.string(),
  aqi_summary: z.string(),
  source_provider: z.string(),
  time_blocks: z.array(TimeBlockPlanSchema),
  generation_mode: z.enum(["gemini_ai", "deterministic_engine"]),
});
export type DailyActionPlanResponse = z.infer<typeof DailyActionPlanResponseSchema>;

export const CommuteComparisonOptionSchema = z.object({
  mode: z.string(),
  label: z.string(),
  estimated_co2_kg_round_trip: z.number(),
  co2_savings_vs_solo_car_kg: z.number(),
  relative_pollution_exposure: z.enum(["low", "moderate", "elevated", "high"]),
  exposure_rationale: z.string(),
  advantages: z.array(z.string()),
  disadvantages: z.array(z.string()),
  is_recommended: z.boolean(),
});

export const CommuteAdvisorResponseSchema = z.object({
  city: z.string(),
  one_way_distance_km: z.number(),
  current_pm2_5: z.number().nullable(),
  current_us_aqi: z.number().nullable(),
  recommended_mode: z.string(),
  recommendation_summary: z.string(),
  emissions_vs_exposure_note: z.string(),
  calculation_assumptions: z.array(z.string()),
  options: z.array(CommuteComparisonOptionSchema),
});
export type CommuteAdvisorResponse = z.infer<typeof CommuteAdvisorResponseSchema>;

export const IndoorGuideSectionSchema = z.object({
  category: z.enum(["ventilation", "air_purification", "household_practices", "indoor_plants"]),
  title: z.string(),
  summary: z.string(),
  budget_tier: z.enum(["zero_cost", "low_cost", "equipment"]),
  action_steps: z.array(z.string()),
  evidence_and_limitations: z.string(),
});

export const IndoorAirGuideResponseSchema = z.object({
  city: z.string(),
  outdoor_pm2_5: z.number().nullable(),
  outdoor_us_aqi: z.number().nullable(),
  recommended_ventilation_window: z.string(),
  purifier_schedule_advice: z.string(),
  cadr_guidance: z.string(),
  sections: z.array(IndoorGuideSectionSchema),
});
export type IndoorAirGuideResponse = z.infer<typeof IndoorAirGuideResponseSchema>;

export interface SustainabilityInput {
  solo_car_trips_replaced_with_metro_per_week: number;
  solo_two_wheeler_trips_replaced_per_week: number;
  errands_combined_per_week: number;
  short_trips_walked_or_cycled_per_week: number;
  average_trip_distance_km: number;
  short_errand_distance_km: number;
  reduced_incense_or_biomass_hours_per_week: number;
  smart_purifier_eco_hours_per_week: number;
}

export interface CalculationAssumption {
  parameter: string;
  value: string;
  source_note: string;
}

export interface SustainabilityMetrics {
  weekly_co2_avoided_kg: number;
  monthly_co2_avoided_kg: number;
  annual_co2_avoided_kg: number;
  weekly_fuel_saved_liters: number;
  monthly_fuel_saved_liters: number;
  weekly_trips_avoided: number;
  sustainable_actions_adopted: number;
  estimated_monthly_fuel_cost_saved_inr: number;
  impact_breakdown: Record<string, number>;
  assumptions: CalculationAssumption[];
  methodology_note: string;
}

export const AssistantActionCardSchema = z.object({
  pillar: z.string(),
  action: z.string(),
  rationale: z.string(),
  caveat: z.string(),
});

export const AssistantStructuredOutputSchema = z.object({
  answer: z.string(),
  key_takeaways: z.array(z.string()),
  recommended_actions: z.array(AssistantActionCardSchema),
  cited_data_points: z.array(z.string()),
  uncertainty_note: z.string(),
});

export const AssistantChatResponseSchema = z.object({
  provider_used: z.enum(["gemini", "deterministic_fallback"]),
  model_name: z.string(),
  fallback_reason: z.string().nullable(),
  environmental_context_timestamp: z.string(),
  environmental_source: z.string(),
  structured_response: AssistantStructuredOutputSchema,
});
export type AssistantChatResponse = z.infer<typeof AssistantChatResponseSchema>;

export const ExplainImpactResponseSchema = z.object({
  provider_used: z.enum(["gemini", "deterministic_fallback"]),
  model_name: z.string(),
  explanation: z.string(),
  key_highlights: z.array(z.string()),
  limitations_note: z.string(),
});
export type ExplainImpactResponse = z.infer<typeof ExplainImpactResponseSchema>;

export const SystemStatusSchema = z.object({
  status: z.string(),
  environmental_provider: z.string(),
  ai: z.object({
    gemini_configured: z.boolean(),
    primary_provider: z.string(),
    model_name: z.string(),
  }),
});
export type SystemStatus = z.infer<typeof SystemStatusSchema>;
