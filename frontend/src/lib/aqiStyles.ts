import type { SeverityLevel } from "@/types/prana";

export interface SeverityStyle {
  badgeBg: string;
  badgeText: string;
  border: string;
  accentBg: string;
  barColor: string;
}

const SEVERITY_STYLE_MAP: Record<SeverityLevel, SeverityStyle> = {
  good: {
    badgeBg: "bg-emerald-100 dark:bg-emerald-950/70",
    badgeText: "text-emerald-800 dark:text-emerald-200",
    border: "border-emerald-300 dark:border-emerald-800",
    accentBg: "bg-emerald-50/70 dark:bg-emerald-950/30",
    barColor: "#059669",
  },
  moderate: {
    badgeBg: "bg-teal-100 dark:bg-teal-950/70",
    badgeText: "text-teal-800 dark:text-teal-200",
    border: "border-teal-300 dark:border-teal-800",
    accentBg: "bg-teal-50/70 dark:bg-teal-950/30",
    barColor: "#0d9488",
  },
  sensitive: {
    badgeBg: "bg-amber-100 dark:bg-amber-950/70",
    badgeText: "text-amber-900 dark:text-amber-200",
    border: "border-amber-300 dark:border-amber-800",
    accentBg: "bg-amber-50/70 dark:bg-amber-950/30",
    barColor: "#d97706",
  },
  unhealthy: {
    badgeBg: "bg-orange-100 dark:bg-orange-950/70",
    badgeText: "text-orange-900 dark:text-orange-200",
    border: "border-orange-300 dark:border-orange-800",
    accentBg: "bg-orange-50/70 dark:bg-orange-950/30",
    barColor: "#ea580c",
  },
  very_unhealthy: {
    badgeBg: "bg-rose-100 dark:bg-rose-950/70",
    badgeText: "text-rose-900 dark:text-rose-200",
    border: "border-rose-300 dark:border-rose-800",
    accentBg: "bg-rose-50/70 dark:bg-rose-950/30",
    barColor: "#e11d48",
  },
  hazardous: {
    badgeBg: "bg-purple-100 dark:bg-purple-950/70",
    badgeText: "text-purple-900 dark:text-purple-200",
    border: "border-purple-300 dark:border-purple-800",
    accentBg: "bg-purple-50/70 dark:bg-purple-950/30",
    barColor: "#7e22ce",
  },
  unknown: {
    badgeBg: "bg-slate-100 dark:bg-slate-800",
    badgeText: "text-slate-700 dark:text-slate-300",
    border: "border-slate-300 dark:border-slate-700",
    accentBg: "bg-slate-50 dark:bg-slate-900",
    barColor: "#64748b",
  },
};

export function getSeverityStyle(level: SeverityLevel): SeverityStyle {
  return SEVERITY_STYLE_MAP[level] ?? SEVERITY_STYLE_MAP.unknown;
}

export const PROFILE_LABELS: Record<string, string> = {
  daily_commuter: "Daily Commuter",
  working_parent: "Working Parent",
  family_young_children: "Family with Young Children",
  senior_citizen: "Senior Citizen",
  outdoor_athlete: "Outdoor Athlete",
  student: "Student",
  general_household: "General Household",
};

export const COMMUTE_LABELS: Record<string, string> = {
  solo_car: "Solo Petrol Car",
  solo_two_wheeler: "Solo Two-Wheeler",
  metro_rail: "Metro Rail",
  public_bus: "Public Bus",
  carpool: "Carpool / Shared Cab",
  walk_cycle: "Walk / Cycle",
  remote_hybrid: "Remote / Hybrid",
};
