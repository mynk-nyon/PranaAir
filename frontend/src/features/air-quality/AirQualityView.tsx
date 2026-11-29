"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ChartContainer";
import { CardSkeleton, ErrorBanner } from "@/components/StateFeedback";
import { usePranaAir } from "@/hooks/usePranaAir";
import { getSeverityStyle } from "@/lib/aqiStyles";

export function AirQualityView() {
  const { airQuality, aqLoading, aqError, refreshAirQuality } = usePranaAir();
  const [chartMetric, setChartMetric] = useState<"pm2_5" | "pm10" | "us_aqi">("pm2_5");

  if (aqLoading && !airQuality) return <CardSkeleton rows={6} />;
  if (aqError) return <ErrorBanner message={aqError} onRetry={refreshAirQuality} />;
  if (!airQuality) return <ErrorBanner message="No air quality snapshot available." onRetry={refreshAirQuality} />;

  const primaryStyle = getSeverityStyle(airQuality.primary_aqi.severity_level);
  const firstForecast = airQuality.hourly_trend.find((h) => h.is_forecast);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Live Air Quality & Forecasts — {airQuality.location.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Provider: {airQuality.source.provider_name} • Observation: {airQuality.source.observation_time_local} ({airQuality.source.timezone}) • Fetched UTC: {airQuality.source.fetched_at_utc}
          </p>
        </div>
      </div>

      {/* Explicit AQI Standard Cards (Never confused with raw μg/m³) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className={`rounded-2xl border p-5 ${primaryStyle.border} bg-white dark:bg-slate-900`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {airQuality.primary_aqi.standard} (Scale: {airQuality.primary_aqi.scale_range})
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${primaryStyle.badgeBg} ${primaryStyle.badgeText}`}>
              {airQuality.primary_aqi.category}
            </span>
          </div>
          <p className="mt-2 text-4xl font-bold tabular-nums text-slate-900 dark:text-white">
            {airQuality.primary_aqi.value ?? "Unavailable"}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {airQuality.primary_aqi.health_implication}
          </p>
        </div>

        {airQuality.secondary_aqi && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {airQuality.secondary_aqi.standard} (Scale: {airQuality.secondary_aqi.scale_range})
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {airQuality.secondary_aqi.category}
              </span>
            </div>
            <p className="mt-2 text-4xl font-bold tabular-nums text-slate-900 dark:text-white">
              {airQuality.secondary_aqi.value ?? "Unavailable"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {airQuality.secondary_aqi.health_implication}
            </p>
          </div>
        )}
      </div>

      {/* Pollutant Concentration Grid */}
      <section aria-label="Pollutant concentrations">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Measured / Modelled Pollutant Concentrations (Distinct from AQI)
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Benchmarks: WHO 2021 24h Guideline & India CPCB 24h NAAQS
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {airQuality.pollutants.map((pollutant) => (
            <div
              key={pollutant.code}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {pollutant.name}
                </span>
                {pollutant.exceeds_cpcb_standard && (
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                    Above CPCB
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {pollutant.value !== null ? pollutant.value : "Unavailable"}
                </span>
                {pollutant.value !== null && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">{pollutant.unit}</span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                {pollutant.who_24h_guideline !== null && (
                  <span>WHO 24h: {pollutant.who_24h_guideline} {pollutant.unit}</span>
                )}
                {pollutant.cpcb_24h_standard !== null && (
                  <span>CPCB: {pollutant.cpcb_24h_standard} {pollutant.unit}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hourly Trend Chart: Past Observations vs Future Forecast */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Hourly Air Quality Trend (Observed Past 12h vs Forecast Next 36h)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dashed vertical boundary separates past/current model hours from upcoming forecasts.
            </p>
          </div>
          <div className="flex gap-1.5">
            {(
              [
                ["pm2_5", "PM2.5 (μg/m³)"],
                ["pm10", "PM10 (μg/m³)"],
                ["us_aqi", "US EPA AQI"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setChartMetric(key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  chartMetric === key
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ChartContainer
          ariaLabel={`Hourly ${chartMetric} trend chart for ${airQuality.location.city}`}
          accessibleTable={{
            caption: `Hourly ${chartMetric} readings and forecasts for ${airQuality.location.city}`,
            headers: ["Time", "Type", "PM2.5 (μg/m³)", "PM10 (μg/m³)", "US EPA AQI"],
            rows: airQuality.hourly_trend.slice(0, 24).map((pt) => [
              pt.hour_label,
              pt.is_forecast ? "Forecast" : "Observed/Current",
              pt.pm2_5 !== null ? pt.pm2_5.toFixed(1) : "Unavailable",
              pt.pm10 !== null ? pt.pm10.toFixed(1) : "Unavailable",
              pt.us_aqi ?? "Unavailable",
            ]),
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={airQuality.hourly_trend} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="pranaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0d9488" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.4} />
              <XAxis dataKey="hour_label" tick={{ fontSize: 11 }} minTickGap={28} />
              <YAxis tick={{ fontSize: 11 }} width={42} />
              <Tooltip
                formatter={(val) => [
                  val ?? "Unavailable",
                  chartMetric === "us_aqi" ? "US EPA AQI" : `${chartMetric.toUpperCase()} (μg/m³)`,
                ]}
                labelFormatter={(label, payload) => {
                  const pt = payload?.[0]?.payload as { is_forecast?: boolean } | undefined;
                  return `${String(label)} • ${pt?.is_forecast ? "Forecast" : "Observed/Current"}`;
                }}
              />
              {firstForecast && (
                <ReferenceLine
                  x={firstForecast.hour_label}
                  stroke="#0f766e"
                  strokeDasharray="4 4"
                  label={{ value: "Forecast →", position: "top", fontSize: 11, fill: "#0f766e" }}
                />
              )}
              <Area
                type="monotone"
                dataKey={chartMetric}
                stroke="#0d9488"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#pranaGradient)"
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>

      {/* Daily Forecast Summary */}
      {airQuality.daily_forecasts.length > 0 && (
        <section aria-label="Multi-day air quality outlook" className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {airQuality.daily_forecasts.map((day) => (
            <div
              key={day.date}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{day.day_label}</h3>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Max US AQI: {day.max_us_aqi ?? "N/A"}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                PM2.5 range: {day.min_pm2_5 ?? "—"} to {day.max_pm2_5 ?? "—"} μg/m³ (avg {day.avg_pm2_5 ?? "—"})
              </p>
              {day.best_window && (
                <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Best window: {day.best_window}
                </p>
              )}
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{day.advisory}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
