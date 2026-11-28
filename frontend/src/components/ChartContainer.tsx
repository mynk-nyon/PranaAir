"use client";

import React, { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Delays Recharts client rendering until mounted so SSR and client trees match
 * cleanly and ResponsiveContainer receives positive viewport dimensions.
 */
export function ChartContainer({
  heightClass = "h-72",
  ariaLabel,
  children,
}: {
  heightClass?: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  return (
    <div role="img" aria-label={ariaLabel} className={`w-full ${heightClass}`}>
      {mounted ? (
        children
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
      )}
    </div>
  );
}
