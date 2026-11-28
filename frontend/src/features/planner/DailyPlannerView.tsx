"use client";

import React, { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, HelpCircle, Sunrise, Sun, Sunset } from "lucide-react";
import { CardSkeleton, ErrorBanner } from "@/components/StateFeedback";
import { usePranaAir } from "@/hooks/usePranaAir";
import { ApiRequestError, pranaApi } from "@/lib/api";
import type { DailyActionPlanResponse } from "@/types/prana";

const PERIOD_ICONS = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
} as const;

export function DailyPlannerView() {
  const { location, profile, airQuality, aqLoading, aqError, refreshAirQuality } = usePranaAir();
  const [state, setState] = useState<{
    requestKey: string;
    plan: DailyActionPlanResponse | null;
    error: string | null;
  }>({ requestKey: "", plan: null, error: null });

  const currentKey = airQuality
    ? `${location.latitude}:${location.longitude}:${airQuality.source.fetched_at_utc}:${JSON.stringify(profile)}`
    : "";

  useEffect(() => {
    if (!airQuality || !currentKey) return;
    let active = true;

    pranaApi
      .getDailyPlan(location, profile, airQuality)
      .then((res) => {
        if (active) setState({ requestKey: currentKey, plan: res, error: null });
      })
      .catch((err: unknown) => {
        if (active) {
          setState((prev) => ({
            requestKey: currentKey,
            plan: prev.plan,
            error: err instanceof ApiRequestError ? err.message : "Failed to generate daily plan.",
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [location, profile, airQuality, currentKey]);

  const loading = Boolean(currentKey && state.requestKey !== currentKey);
  const { plan, error } = state;

  if ((aqLoading && !airQuality) || (loading && !plan)) return <CardSkeleton rows={3} />;
  if (aqError) return <ErrorBanner message={aqError} onRetry={refreshAirQuality} />;
  if (error) return <ErrorBanner title="Action planner unavailable" message={error} onRetry={refreshAirQuality} />;
  if (!plan) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                Personalized Daily Action Plan — {plan.city}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Profile: {plan.profile_type} • {plan.aqi_summary}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            Grounded in {plan.source_provider}
          </span>
        </div>
      </div>

      <div className="space-y-5">
        {plan.time_blocks.map((block) => {
          const Icon = PERIOD_ICONS[block.period];
          return (
            <section
              key={block.period}
              aria-label={block.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {block.label} ({block.time_window})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{block.window_outlook}</p>
                  </div>
                </div>
                {block.estimated_pm2_5_range && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Window PM2.5: {block.estimated_pm2_5_range}
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                {block.recommendations.map((rec, idx) => (
                  <article
                    key={idx}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                          {rec.pillar}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            rec.priority === "high"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : rec.priority === "medium"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {rec.priority} priority
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{rec.title}</h3>
                      <p className="flex items-start gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                        <span>{rec.recommended_action}</span>
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">Why:</strong> {rec.reason}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">Expected benefit:</strong>{" "}
                        {rec.expected_benefit}
                      </p>
                    </div>

                    <div className="mt-3 space-y-1 border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <p>
                        <strong>Verified data:</strong> {rec.supporting_data}
                      </p>
                      <p className="flex items-start gap-1">
                        <HelpCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>Uncertainty:</strong> {rec.limitations_or_uncertainty}
                        </span>
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
