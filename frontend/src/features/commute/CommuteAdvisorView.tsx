"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, TrainFront } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ChartContainer";
import { CardSkeleton, ErrorBanner } from "@/components/StateFeedback";
import { usePranaAir } from "@/hooks/usePranaAir";
import { ApiRequestError, pranaApi } from "@/lib/api";
import type { CommuteAdvisorResponse } from "@/types/prana";

const EXPOSURE_BADGES: Record<string, string> = {
  low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  moderate: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200",
  elevated: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  high: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
};

export function CommuteAdvisorView() {
  const { location, profile, aqError, refreshAirQuality } = usePranaAir();
  const defaultProfileDistance = Math.max(1, profile.commute_distance_km_one_way || 12);
  const [overrideDistance, setOverrideDistance] = useState<{
    base: number;
    value: number;
  } | null>(null);

  const distanceKm =
    overrideDistance && overrideDistance.base === defaultProfileDistance
      ? overrideDistance.value
      : defaultProfileDistance;

  const [state, setState] = useState<{
    requestKey: string;
    data: CommuteAdvisorResponse | null;
    error: string | null;
  }>({ requestKey: "", data: null, error: null });

  const currentKey = `${location.latitude}:${location.longitude}:${distanceKm}:${JSON.stringify(profile)}`;

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      pranaApi
        .getCommuteComparison(location, profile, distanceKm)
        .then((res) => {
          if (active) setState({ requestKey: currentKey, data: res, error: null });
        })
        .catch((err: unknown) => {
          if (active) {
            setState((prev) => ({
              requestKey: currentKey,
              data: prev.data,
              error: err instanceof ApiRequestError ? err.message : "Failed to load commute comparison.",
            }));
          }
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [location, profile, distanceKm, currentKey]);

  const loading = state.requestKey !== currentKey;
  const { data, error } = state;

  if (aqError) return <ErrorBanner message={aqError} onRetry={refreshAirQuality} />;
  if (loading && !data) return <CardSkeleton rows={3} />;
  if (error) return <ErrorBanner title="Commute advisor unavailable" message={error} onRetry={refreshAirQuality} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Header & Distance Control */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <TrainFront className="mt-1 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                Smart Commute & Low-Emission Advisor — {data.city}
              </h1>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {data.recommendation_summary}
              </p>
            </div>
          </div>

          <div className="w-full shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-3 md:w-64 dark:border-slate-800 dark:bg-slate-950">
            <label htmlFor="commute-dist-slider" className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>One-way commute distance</span>
              <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {distanceKm} km
              </span>
            </label>
            <input
              id="commute-dist-slider"
              type="range"
              min={1}
              max={60}
              step={1}
              value={distanceKm}
              onChange={(e) =>
                setOverrideDistance({
                  base: defaultProfileDistance,
                  value: Number(e.target.value),
                })
              }
              className="mt-2 w-full accent-emerald-600"
            />
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <p>{data.emissions_vs_exposure_note}</p>
        </div>
      </section>

      {/* Emissions Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          Estimated Round-Trip Tailpipe / Grid CO₂ Emissions (kg CO₂)
        </h2>
        <ChartContainer heightClass="h-64" ariaLabel="Round-trip CO2 emissions comparison across commute modes">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.options}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis type="number" tick={{ fontSize: 11 }} unit=" kg" />
              <YAxis dataKey="label" type="category" width={160} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => [`${String(val)} kg CO₂`, "Round-trip emissions"]} />
              <Bar dataKey="estimated_co2_kg_round_trip" fill="#059669" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>

      {/* Detailed Option Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.options.map((opt) => (
          <article
            key={opt.mode}
            className={`rounded-2xl border p-4 transition ${
              opt.is_recommended
                ? "border-emerald-400 bg-emerald-50/40 dark:border-emerald-700 dark:bg-emerald-950/20"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{opt.label}</h3>
              <div className="flex items-center gap-2">
                {opt.is_recommended && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Recommended
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                    EXPOSURE_BADGES[opt.relative_pollution_exposure] ?? ""
                  }`}
                >
                  Exposure: {opt.relative_pollution_exposure}
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-4 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Round-trip CO₂: </span>
                <strong className="tabular-nums text-slate-900 dark:text-white">
                  {opt.estimated_co2_kg_round_trip.toFixed(2)} kg
                </strong>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Avoided vs Solo Car: </span>
                <strong className="tabular-nums text-emerald-700 dark:text-emerald-400">
                  {opt.co2_savings_vs_solo_car_kg.toFixed(2)} kg
                </strong>
              </div>
            </div>

            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{opt.exposure_rationale}</p>

            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] sm:grid-cols-2 dark:border-slate-800">
              <div>
                <p className="font-semibold text-emerald-700 dark:text-emerald-400">Advantages</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-400">
                  {opt.advantages.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-semibold text-amber-700 dark:text-amber-400">Trade-offs</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-400">
                  {opt.disadvantages.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Calculation Assumptions */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <p className="font-semibold text-slate-800 dark:text-slate-200">Documented Calculation Assumptions</p>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
          {data.calculation_assumptions.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
