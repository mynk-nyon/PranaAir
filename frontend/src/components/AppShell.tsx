"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  CalendarClock,
  Home,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TrainFront,
  Wind,
  X,
} from "lucide-react";
import { AqiSeverityBadge } from "@/components/AqiSeverityBadge";
import { LocationPicker } from "@/components/LocationPicker";
import { ProfileOnboardingModal } from "@/components/ProfileOnboardingModal";
import { usePranaAir } from "@/hooks/usePranaAir";
import { getSeverityStyle, PROFILE_LABELS } from "@/lib/aqiStyles";
import type { NavSection } from "@/types/prana";

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "air-quality", label: "Air Quality", icon: Activity },
  { id: "daily-planner", label: "Daily Planner", icon: CalendarClock },
  { id: "smart-commute", label: "Smart Commute", icon: TrainFront },
  { id: "indoor-air", label: "Indoor Air", icon: Home },
  { id: "sustainability", label: "Sustainability", icon: Leaf },
  { id: "ai-assistant", label: "AI Assistant", icon: Bot },
  { id: "settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeSection,
    setActiveSection,
    location,
    profile,
    setOnboardingOpen,
    airQuality,
    aqLoading,
    aqError,
    refreshAirQuality,
    scenarios,
    activeScenarioId,
    loadScenario,
    theme,
    toggleTheme,
    systemStatus,
  } = usePranaAir();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const severityStyle = getSeverityStyle(airQuality?.primary_aqi.severity_level ?? "unknown");
  const profileLabel = PROFILE_LABELS[profile.profile_type] ?? "General Household";

  const liveAnnouncement = aqLoading
    ? `Loading live air quality readings for ${location.city}.`
    : aqError
      ? `Error loading air quality for ${location.city}: ${aqError}`
      : airQuality
        ? `Live air quality for ${airQuality.location.city}: ${airQuality.primary_aqi.standard} ${airQuality.primary_aqi.value ?? "unavailable"}, ${airQuality.primary_aqi.category}.`
        : "";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Screen-reader live announcement for async location/AQI changes */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-nav"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <Wind className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                    PranaAir
                  </span>
                  <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800 sm:inline dark:bg-emerald-950 dark:text-emerald-200">
                    India Air Intelligence
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-600 sm:block dark:text-slate-300">
                  Breathe Better. Live Healthier. Make Every Breath Count.
                </p>
              </div>
            </div>
          </div>

          <LocationPicker />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50/80 px-3 text-xs font-medium text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-950"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{profileLabel}</span>
            </button>

            <button
              type="button"
              onClick={refreshAirQuality}
              disabled={aqLoading}
              aria-label="Refresh live air quality readings"
              title="Refresh live air quality readings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-4 w-4 ${aqLoading ? "animate-spin motion-reduce:animate-none" : ""}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {theme === "light" ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Evaluator One-Click Sample Scenarios Bar */}
        {scenarios.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60">
            <div
              role="region"
              aria-label="Evaluator sample scenarios"
              className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6"
            >
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                <Sparkles className="h-3 w-3 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                Live Scenarios:
              </span>
              {scenarios.map((scenario) => {
                const isActive = activeScenarioId === scenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => loadScenario(scenario)}
                    title={scenario.subtitle}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      isActive
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-600"
                    }`}
                  >
                    {scenario.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace Grid */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className={`${mobileMenuOpen ? "block" : "hidden"} w-full shrink-0 lg:block lg:w-60`}>
          <nav
            id="primary-nav"
            aria-label="Primary navigation"
            className="sticky top-28 space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Live Reading Quick Status Card */}
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className={`rounded-xl border p-3 ${severityStyle.border} ${severityStyle.accentBg}`}>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  <span>{airQuality?.location.city ?? location.city}</span>
                  <span>{airQuality?.primary_aqi.standard === "US EPA AQI" ? "US AQI" : "AQI"}</span>
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {airQuality?.primary_aqi.value ?? "—"}
                  </span>
                  <AqiSeverityBadge
                    compact
                    level={airQuality?.primary_aqi.severity_level ?? "unknown"}
                    label={airQuality?.primary_aqi.category ?? (aqLoading ? "Fetching..." : "Unavailable")}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                  {systemStatus?.ai.gemini_configured
                    ? `AI: Gemini (${systemStatus.ai.model_name})`
                    : "AI: Deterministic Engine Ready"}
                </p>
              </div>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 space-y-6 focus:outline-none">
          {children}
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white/80 py-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          PranaAir — Live data via Open-Meteo Air Quality &amp; Geocoding APIs • Deterministic impact math • Grounded GenAI explanations
        </div>
      </footer>

      <ProfileOnboardingModal />
    </div>
  );
}
