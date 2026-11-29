"use client";

import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { getSeverityStyle } from "@/lib/aqiStyles";
import type { SeverityLevel } from "@/types/prana";

/**
 * Accessible severity pill combining color, border/contrast, and a non-color icon.
 */
export function AqiSeverityBadge({
  level,
  label,
  compact = false,
}: {
  level: SeverityLevel;
  label: string;
  compact?: boolean;
}) {
  const style = getSeverityStyle(level);
  const isLowRisk = level === "good" || level === "moderate";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold ${style.badgeBg} ${style.badgeText} ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
      }`}
    >
      {isLowRisk ? (
        <CheckCircle2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      ) : (
        <AlertTriangle className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}
