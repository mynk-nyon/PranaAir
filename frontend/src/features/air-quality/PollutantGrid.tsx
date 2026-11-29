"use client";

import React from "react";
import type { PollutantReading } from "@/types/prana";

/** Grid of individual pollutant concentrations benchmarked against WHO 2021 and India CPCB NAAQS. */
export function PollutantGrid({ pollutants }: { pollutants: PollutantReading[] }) {
  return (
    <section aria-label="Pollutant concentrations">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Measured / Modelled Pollutant Concentrations (Distinct from AQI)
        </h2>
        <span className="text-[11px] text-slate-600 dark:text-slate-300">
          Benchmarks: WHO 2021 24h Guideline &amp; India CPCB 24h NAAQS
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pollutants.map((pollutant) => (
          <div
            key={pollutant.code}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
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
                <span className="text-xs text-slate-600 dark:text-slate-300">{pollutant.unit}</span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              {pollutant.who_24h_guideline !== null && (
                <span>
                  WHO 24h: {pollutant.who_24h_guideline} {pollutant.unit}
                </span>
              )}
              {pollutant.cpcb_24h_standard !== null && (
                <span>
                  CPCB: {pollutant.cpcb_24h_standard} {pollutant.unit}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
