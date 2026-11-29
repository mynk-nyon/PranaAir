"use client";

import React, { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export interface AccessibleChartTable {
  caption: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

/**
 * Delays Recharts client rendering until mounted for clean SSR hydration and
 * exposes an optional keyboard/screen-reader accessible data table fallback.
 */
export function ChartContainer({
  heightClass = "h-72",
  ariaLabel,
  accessibleTable,
  children,
}: {
  heightClass?: string;
  ariaLabel: string;
  accessibleTable?: AccessibleChartTable;
  children: React.ReactNode;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  return (
    <div className="space-y-2.5">
      <div role="img" aria-label={ariaLabel} className={`w-full ${heightClass}`}>
        {mounted ? (
          children
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none dark:bg-slate-800/60" />
        )}
      </div>

      {accessibleTable && accessibleTable.rows.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <summary className="cursor-pointer select-none font-medium text-slate-700 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400">
            View accessible data table ({accessibleTable.rows.length} rows)
          </summary>
          <div className="mt-2 max-h-56 overflow-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">{accessibleTable.caption}</caption>
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  {accessibleTable.headers.map((header) => (
                    <th key={header} scope="col" className="py-1.5 pr-4 font-semibold">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {accessibleTable.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="py-1.5 pr-4 tabular-nums text-slate-700 dark:text-slate-300"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
