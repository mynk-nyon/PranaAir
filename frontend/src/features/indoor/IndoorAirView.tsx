"use client";

import React, { useEffect, useState } from "react";
import { Fan, Flower2, Home, ShieldCheck, Wind } from "lucide-react";
import { CardSkeleton, ErrorBanner } from "@/components/StateFeedback";
import { usePranaAir } from "@/hooks/usePranaAir";
import { ApiRequestError, pranaApi } from "@/lib/api";
import type { IndoorAirGuideResponse } from "@/types/prana";

const CATEGORY_META = {
  ventilation: { icon: Wind, badge: "Zero Cost" },
  air_purification: { icon: Fan, badge: "Equipment / CADR" },
  household_practices: { icon: ShieldCheck, badge: "Low / Zero Cost" },
  indoor_plants: { icon: Flower2, badge: "Realistic Context" },
} as const;

export function IndoorAirView() {
  const { location, profile, airQuality, aqLoading, aqError, refreshAirQuality } = usePranaAir();
  const [state, setState] = useState<{
    requestKey: string;
    guide: IndoorAirGuideResponse | null;
    error: string | null;
  }>({ requestKey: "", guide: null, error: null });

  const currentKey = airQuality
    ? `${location.latitude}:${location.longitude}:${airQuality.source.fetched_at_utc}:${JSON.stringify(profile)}`
    : "";

  useEffect(() => {
    if (!airQuality || !currentKey) return;
    let active = true;

    pranaApi
      .getIndoorGuide(location, profile, airQuality)
      .then((res) => {
        if (active) setState({ requestKey: currentKey, guide: res, error: null });
      })
      .catch((err: unknown) => {
        if (active) {
          setState((prev) => ({
            requestKey: currentKey,
            guide: prev.guide,
            error: err instanceof ApiRequestError ? err.message : "Failed to load indoor air guide.",
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [location, profile, airQuality, currentKey]);

  const loading = Boolean(currentKey && state.requestKey !== currentKey);
  const { guide, error } = state;

  if ((aqLoading && !airQuality) || (loading && !guide)) return <CardSkeleton rows={4} />;
  if (aqError) return <ErrorBanner message={aqError} onRetry={refreshAirQuality} />;
  if (error) return <ErrorBanner title="Indoor guide unavailable" message={error} onRetry={refreshAirQuality} />;
  if (!guide) return null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <Home className="mt-1 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <div className="space-y-2">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Indoor Air Quality Optimization Guide — {guide.city}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Outdoor reference: PM2.5 = {guide.outdoor_pm2_5 ?? "Unavailable"} μg/m³ • US EPA AQI ={" "}
              {guide.outdoor_us_aqi ?? "Unavailable"} • Purifier in profile:{" "}
              {profile.has_air_purifier ? "Yes (HEPA schedule active)" : "No (low-cost containment priority)"}
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-2">
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-950 dark:border-teal-900 dark:bg-teal-950/30 dark:text-teal-100">
                <p className="font-semibold">Recommended Ventilation Schedule</p>
                <p className="mt-1">{guide.recommended_ventilation_window}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
                <p className="font-semibold">Purification & Filtration Guidance</p>
                <p className="mt-1">{guide.purifier_schedule_advice}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {guide.sections.map((section) => {
          const meta = CATEGORY_META[section.category];
          const Icon = meta.icon;
          return (
            <article
              key={section.category}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">{section.title}</h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {meta.badge}
                  </span>
                </div>

                <p className="mt-3 text-xs font-medium text-slate-800 dark:text-slate-200">{section.summary}</p>

                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                  {section.action_steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <strong>Evidence & limitations:</strong> {section.evidence_and_limitations}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
