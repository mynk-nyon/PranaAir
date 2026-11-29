"use client";

import React, { useState } from "react";
import { Leaf, RotateCcw, Sparkles } from "lucide-react";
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
import { usePranaAir } from "@/hooks/usePranaAir";
import { ApiRequestError, pranaApi } from "@/lib/api";
import { DEFAULT_SUSTAINABILITY_INPUT } from "@/lib/sustainability";
import type { ExplainImpactResponse, SustainabilityInput } from "@/types/prana";

export function SustainabilityView() {
  const {
    location,
    profile,
    sustainabilityInput,
    setSustainabilityInput,
    sustainabilityMetrics,
  } = usePranaAir();

  const [explanation, setExplanation] = useState<ExplainImpactResponse | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const updateField = (key: keyof SustainabilityInput, value: number) => {
    setSustainabilityInput({
      ...sustainabilityInput,
      [key]: Math.max(0, value),
    });
  };

  const handleExplain = async () => {
    setExplaining(true);
    setExplainError(null);
    try {
      const res = await pranaApi.explainImpact({
        city: location.city,
        profile,
        metrics: sustainabilityMetrics,
      });
      setExplanation(res);
    } catch (err: unknown) {
      setExplainError(err instanceof ApiRequestError ? err.message : "Could not generate impact explanation.");
    } finally {
      setExplaining(false);
    }
  };

  const chartData = [
    { label: "Car → Metro", kg: sustainabilityMetrics.impact_breakdown.car_to_metro_kg ?? 0 },
    { label: "2-Wheeler → Metro", kg: sustainabilityMetrics.impact_breakdown.two_wheeler_to_metro_kg ?? 0 },
    { label: "Combined Errands", kg: sustainabilityMetrics.impact_breakdown.trip_combining_kg ?? 0 },
    { label: "Walk / Cycle", kg: sustainabilityMetrics.impact_breakdown.active_travel_kg ?? 0 },
    { label: "Purifier Eco Mode", kg: sustainabilityMetrics.impact_breakdown.purifier_eco_mode_kg ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 dark:border-emerald-900 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly CO₂ Avoided</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {sustainabilityMetrics.weekly_co2_avoided_kg.toFixed(2)} kg
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {sustainabilityMetrics.annual_co2_avoided_kg.toFixed(1)} kg / year
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Fuel Saved</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {sustainabilityMetrics.monthly_fuel_saved_liters.toFixed(2)} L
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            ~₹{sustainabilityMetrics.estimated_monthly_fuel_cost_saved_inr.toFixed(0)} / month
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Solo Trips Avoided / Week</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {sustainabilityMetrics.weekly_trips_avoided}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Motorized journeys replaced/combined</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Habits Adopted</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {sustainabilityMetrics.sustainable_actions_adopted} / 6
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Deterministic TypeScript engine</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Sliders */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h1 className="text-base font-bold text-slate-900 dark:text-white">
                Interactive Sustainability Calculator
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setSustainabilityInput(DEFAULT_SUSTAINABILITY_INPUT)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
            </button>
          </div>

          {(
            [
              ["solo_car_trips_replaced_with_metro_per_week", "Solo car trips shifted to Metro (per week)", 0, 20, 1],
              ["solo_two_wheeler_trips_replaced_per_week", "Solo 2-wheeler trips shifted to Metro (per week)", 0, 20, 1],
              ["errands_combined_per_week", "Errand trips eliminated by combining stops (per week)", 0, 15, 1],
              ["short_trips_walked_or_cycled_per_week", "Short motorized trips walked/cycled (per week)", 0, 20, 1],
              ["average_trip_distance_km", "Average commute trip distance (km)", 1, 50, 0.5],
              ["smart_purifier_eco_hours_per_week", "Purifier Eco/Sleep scheduling (hours/week)", 0, 84, 2],
            ] as const
          ).map(([field, label, min, max, step]) => (
            <div key={field}>
              <div className="flex justify-between text-xs">
                <label htmlFor={`sust-${field}`} className="font-medium text-slate-700 dark:text-slate-300">
                  {label}
                </label>
                <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {sustainabilityInput[field]}
                </span>
              </div>
              <input
                id={`sust-${field}`}
                type="range"
                min={min}
                max={max}
                step={step}
                value={sustainabilityInput[field]}
                aria-valuetext={`${sustainabilityInput[field]}`}
                onChange={(e) => updateField(field, Number(e.target.value))}
                className="mt-1.5 w-full accent-emerald-600"
              />
            </div>
          ))}
        </section>

        {/* Breakdown Chart + AI Explanation */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Weekly CO₂ Avoided by Action (kg CO₂ / week)
          </h2>

          <ChartContainer
            heightClass="h-56"
            ariaLabel="Weekly CO2 avoided breakdown bar chart"
            accessibleTable={{
              caption: "Weekly CO2 avoided breakdown by sustainable action in kg CO2 per week",
              headers: ["Action Category", "Weekly CO₂ Avoided (kg)"],
              rows: chartData.map((row) => [row.label, row.kg.toFixed(2)]),
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} unit=" kg" />
                <Tooltip formatter={(v) => [`${String(v)} kg CO₂/wk`, "Avoided"]} />
                <Bar dataKey="kg" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                AI Narrative Explanation (explains exact numbers above without altering them)
              </p>
              <button
                type="button"
                onClick={handleExplain}
                disabled={explaining}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {explaining ? "Generating..." : "Explain My Impact"}
              </button>
            </div>

            {explainError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{explainError}</p>
            )}

            {explanation && (
              <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex items-center justify-between text-[11px] text-emerald-800 dark:text-emerald-300">
                  <span className="font-semibold">
                    {explanation.provider_used === "gemini" ? "Gemini AI Explanation" : "Deterministic Explanation"}
                  </span>
                  <span>{explanation.model_name}</span>
                </div>
                <p className="leading-relaxed text-slate-800 dark:text-slate-200">{explanation.explanation}</p>
                <ul className="list-disc space-y-0.5 pl-4 text-slate-700 dark:text-slate-300">
                  {explanation.key_highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{explanation.limitations_note}</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Transparent Assumptions Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Transparent Calculation Assumptions & Methodology
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{sustainabilityMetrics.methodology_note}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-4 font-semibold">Parameter</th>
                <th className="py-2 pr-4 font-semibold">Value Used</th>
                <th className="py-2 font-semibold">Reference / Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sustainabilityMetrics.assumptions.map((a) => (
                <tr key={a.parameter}>
                  <td className="py-2 pr-4 font-medium text-slate-800 dark:text-slate-200">{a.parameter}</td>
                  <td className="py-2 pr-4 tabular-nums text-emerald-700 dark:text-emerald-400">{a.value}</td>
                  <td className="py-2 text-slate-600 dark:text-slate-400">{a.source_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
