"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export function ErrorBanner({
  title = "Live environmental data unavailable",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-300 bg-rose-50/90 p-5 text-rose-950 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-100"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-rose-800 dark:text-rose-200">{message}</p>
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
              PranaAir never substitutes mock AQI readings when live data is unreachable.
            </p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry Live Fetch
          </button>
        )}
      </div>
    </div>
  );
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading live environmental data"
      className="animate-pulse space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}
