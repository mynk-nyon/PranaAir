"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CloudSun,
  Home,
  Info,
  Leaf,
  ShieldAlert,
  TrainFront,
} from "lucide-react";
import { CardSkeleton, ErrorBanner } from "@/components/StateFeedback";
import { usePranaAir } from "@/hooks/usePranaAir";
import { COMMUTE_LABELS, getSeverityStyle, PROFILE_LABELS } from "@/lib/aqiStyles";

export function OverviewView() {
  const {
    airQuality,
    aqLoading,
    aqError,
    refreshAirQuality,
    profile,
    sustainabilityMetrics,
    setActiveSection,
    setOnboardingOpen,
  } = usePranaAir();

  if (aqLoading && !airQuality) {
    return <CardSkeleton rows={3} />;
  }

  if (aqError) {
    return <ErrorBanner message={aqError} onRetry={refreshAirQuality} />;
  }

  if (!airQuality) {
    return (
      <ErrorBanner
        message="No environmental snapshot is loaded yet."
        onRetry={refreshAirQuality}
      />
    );
  }

  const style = getSeverityStyle(airQuality.primary_aqi.severity_level);
  const pm25 = airQuality.pollutants.find((p) => p.code === "pm2_5");
  const pm10 = airQuality.pollutants.find((p) => p.code === "pm10");
  const no2 = airQuality.pollutants.find((p) => p.code === "no2");

  return (
    <div className="space-y-6">
      {/* Live Environmental Intelligence Hero */}
      <section
        aria-label="Live air quality overview"
        className={`rounded-2xl border p-6 shadow-xs ${style.border} bg-white dark:bg-slate-900`}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {airQuality.location.name}
              </span>
              <span>•</span>
              <span>Source: {airQuality.source.provider_name}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Observed {airQuality.source.observation_time_local} ({airQuality.source.timezone})
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4 pt-1">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {airQuality.primary_aqi.standard} ({airQuality.primary_aqi.scale_range})
                </p>
                <div className="flex items-baseline gap-3">
                  <span className="text-5xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                    {airQuality.primary_aqi.value ?? "N/A"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${style.badgeBg} ${style.badgeText}`}
                  >
                    {airQuality.primary_aqi.severity_level === "good" ||
                    airQuality.primary_aqi.severity_level === "moderate" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {airQuality.primary_aqi.category}
                  </span>
                </div>
              </div>

              {airQuality.secondary_aqi && (
                <div className="border-l border-slate-200 pl-4 dark:border-slate-700">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {airQuality.secondary_aqi.standard}
                  </p>
                  <p className="text-lg font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {airQuality.secondary_aqi.value ?? "N/A"}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      ({airQuality.secondary_aqi.category})
                    </span>
                  </p>
                </div>
              )}
            </div>

            <p className="max-w-2xl text-sm text-slate-700 dark:text-slate-300">
              {airQuality.primary_aqi.health_implication}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:w-80">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">PM2.5</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {pm25?.value !== null && pm25?.value !== undefined ? pm25.value : "—"}
              </p>
              <p className="text-[10px] text-slate-500">{pm25?.unit ?? "μg/m³"}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">PM10</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {pm10?.value !== null && pm10?.value !== undefined ? pm10.value : "—"}
              </p>
              <p className="text-[10px] text-slate-500">{pm10?.unit ?? "μg/m³"}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">NO₂</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {no2?.value !== null && no2?.value !== undefined ? no2.value : "—"}
              </p>
              <p className="text-[10px] text-slate-500">{no2?.unit ?? "μg/m³"}</p>
            </div>
          </div>
        </div>

        {/* Forecast windows */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
          <div className="flex items-start gap-2.5 text-xs">
            <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Cleanest Upcoming Window:{" "}
              </span>
              <span className="text-slate-600 dark:text-slate-400">
                {airQuality.cleanest_upcoming_window ?? "Insufficient forecast hours"}
              </span>
            </div>
          </div>
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Peak Smog Window:{" "}
              </span>
              <span className="text-slate-600 dark:text-slate-400">
                {airQuality.peak_pollution_window ?? "Insufficient forecast hours"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Three Mandatory Pillars Summary Cards */}
      <section aria-label="Three environmental intelligence pillars" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              <TrainFront className="h-4 w-4" aria-hidden="true" />
              Pillar 1 • Low-Emission Routines
            </div>
            <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
              Commute & Activity Timing
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Tailored for <strong className="text-slate-800 dark:text-slate-200">{PROFILE_LABELS[profile.profile_type]}</strong>{" "}
              ({COMMUTE_LABELS[profile.commute_method]}, {profile.commute_distance_km_one_way} km one-way). Compare tailpipe CO₂ vs personal exposure.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveSection("daily-planner")}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              Daily Action Plan <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("smart-commute")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Smart Commute
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">
              <Home className="h-4 w-4" aria-hidden="true" />
              Pillar 2 • Indoor Air Optimization
            </div>
            <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
              Ventilation & Filtration Guide
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {profile.has_air_purifier
                ? "HEPA purifier detected in profile: get CADR sizing, bedroom sleep schedules, and safe midday ventilation windows."
                : "No purifier mode: get zero-cost bedroom sealing, wet-mopping, kitchen exhaust, and safe midday cross-ventilation guidance."}
            </p>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setActiveSection("indoor-air")}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              Open Indoor Guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              <Leaf className="h-4 w-4" aria-hidden="true" />
              Pillar 3 • Measurable Impact
            </div>
            <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
              {sustainabilityMetrics.monthly_co2_avoided_kg.toFixed(1)} kg CO₂ Avoided / Month
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Deterministic estimate across {sustainabilityMetrics.weekly_trips_avoided} weekly solo trips replaced/combined (~{sustainabilityMetrics.monthly_fuel_saved_liters.toFixed(1)} L petrol saved/mo).
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveSection("sustainability")}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              Adjust Calculator <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Edit Profile
            </button>
          </div>
        </div>
      </section>

      {/* Transparent Data Attribution */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium text-slate-800 dark:text-slate-200">
              Verified Environmental Data Integrity ({airQuality.source.model_or_network})
            </p>
            <ul className="list-disc space-y-0.5 pl-4">
              {airQuality.data_notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
