"use client";

import React, { useState } from "react";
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
    profile,
    setOnboardingOpen,
    airQuality,
    aqLoading,
    refreshAirQuality,
    scenarios,
    activeScenarioId,
    loadScenario,
    theme,
    toggleTheme,
    systemStatus,
  } = usePranaAir();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const severityStyle = getSeverityStyle(airQuality?.primary_aqi.severity_level ?? "unknown");
  const profileLabel = PROFILE_LABELS[profile.profile_type] ?? "General Household";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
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
                  <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 sm:inline dark:bg-emerald-950 dark:text-emerald-300">
                    India Air Intelligence
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-950"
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:text-emerald-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <RefreshCw className={`h-4 w-4 ${aqLoading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Evaluator One-Click Sample Scenarios Bar */}
        {scenarios.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60">
            <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6">
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3 w-3 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                Live Scenarios:
              </span>
              {scenarios.map((scenario) => {
                const isActive = activeScenarioId === scenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => loadScenario(scenario)}
                    title={scenario.subtitle}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      isActive
                        ? "border-emerald-500 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-700"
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
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        {/* Sidebar Navigation */}
        <aside
          aria-label="Primary navigation"
          className={`${mobileMenuOpen ? "block" : "hidden"} w-full shrink-0 lg:block lg:w-60`}
        >
          <nav className="sticky top-28 space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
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
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Live Reading Quick Status Card in Sidebar */}
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className={`rounded-xl border p-3 ${severityStyle.border} ${severityStyle.accentBg}`}>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  <span>{airQuality?.location.city ?? "Loading..."}</span>
                  <span>{airQuality?.primary_aqi.standard === "US EPA AQI" ? "US AQI" : "AQI"}</span>
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {airQuality?.primary_aqi.value ?? "—"}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${severityStyle.badgeBg} ${severityStyle.badgeText}`}
                  >
                    {airQuality?.primary_aqi.category ?? (aqLoading ? "Fetching..." : "Unavailable")}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  {systemStatus?.ai.gemini_configured
                    ? `AI: Gemini (${systemStatus.ai.model_name})`
                    : "AI: Deterministic Engine Ready"}
                </p>
              </div>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main id="main-content" className="min-w-0 flex-1 space-y-6">
          {children}
        </main>
      </div>

      <ProfileOnboardingModal />
    </div>
  );
}
