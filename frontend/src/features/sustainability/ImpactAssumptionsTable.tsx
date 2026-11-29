"use client";

import React from "react";
import type { CalculationAssumption } from "@/types/prana";

/** Transparent emission-factor and methodology reference table for sustainability metrics. */
export function ImpactAssumptionsTable({
  methodologyNote,
  assumptions,
}: {
  methodologyNote: string;
  assumptions: CalculationAssumption[];
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
        Transparent Calculation Assumptions &amp; Methodology
      </h2>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{methodologyNote}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <th scope="col" className="py-2 pr-4 font-semibold">Parameter</th>
              <th scope="col" className="py-2 pr-4 font-semibold">Value Used</th>
              <th scope="col" className="py-2 font-semibold">Reference / Basis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {assumptions.map((a) => (
              <tr key={a.parameter}>
                <td className="py-2 pr-4 font-medium text-slate-800 dark:text-slate-200">{a.parameter}</td>
                <td className="py-2 pr-4 tabular-nums text-emerald-700 dark:text-emerald-400">{a.value}</td>
                <td className="py-2 text-slate-600 dark:text-slate-300">{a.source_note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
