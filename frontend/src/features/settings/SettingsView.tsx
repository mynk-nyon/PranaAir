"use client";

import React, { useState } from "react";
import { CheckCircle2, Settings, Shield, Sparkles } from "lucide-react";
import { usePranaAir } from "@/hooks/usePranaAir";
import { COMMUTE_LABELS, PROFILE_LABELS } from "@/lib/aqiStyles";
import type { CommuteMethod, HouseholdProfile, OutdoorFrequency, ProfileType } from "@/types/prana";

function SettingsProfileForm({
  initialProfile,
  onSave,
}: {
  initialProfile: HouseholdProfile;
  onSave: (next: HouseholdProfile) => void;
}) {
  const [form, setForm] = useState<HouseholdProfile>(initialProfile);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="set-profile" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Lifestyle Profile
        </label>
        <select
          id="set-profile"
          value={form.profile_type}
          onChange={(e) => setForm({ ...form, profile_type: e.target.value as ProfileType })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          {Object.entries(PROFILE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="set-commute" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Typical Commute Method
        </label>
        <select
          id="set-commute"
          value={form.commute_method}
          onChange={(e) => setForm({ ...form, commute_method: e.target.value as CommuteMethod })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          {Object.entries(COMMUTE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="set-schedule" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Work / School Schedule
        </label>
        <input
          id="set-schedule"
          type="text"
          value={form.work_schedule}
          onChange={(e) => setForm({ ...form, work_schedule: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      <div>
        <label htmlFor="set-outdoor" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Outdoor Activity Frequency
        </label>
        <select
          id="set-outdoor"
          value={form.outdoor_frequency}
          onChange={(e) => setForm({ ...form, outdoor_frequency: e.target.value as OutdoorFrequency })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="minimal">Minimal</option>
          <option value="moderate">Moderate</option>
          <option value="daily_active">Daily Active</option>
        </select>
      </div>

      <div>
        <label htmlFor="set-dist" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          One-Way Commute Distance (km)
        </label>
        <input
          id="set-dist"
          type="number"
          min={0}
          max={150}
          step={0.5}
          value={form.commute_distance_km_one_way}
          onChange={(e) =>
            setForm({ ...form, commute_distance_km_one_way: Math.max(0, Number(e.target.value) || 0) })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      <div>
        <label htmlFor="set-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Household Size
        </label>
        <input
          id="set-size"
          type="number"
          min={1}
          max={20}
          value={form.household_size}
          onChange={(e) => setForm({ ...form, household_size: Math.max(1, Number(e.target.value) || 1) })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={form.has_air_purifier}
            onChange={(e) => setForm({ ...form, has_air_purifier: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          HEPA Air Purifier Available at Home
        </label>
      </div>

      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
        >
          Save Household Profile
        </button>
        {savedBanner && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Profile updated
          </span>
        )}
      </div>
    </form>
  );
}

export function SettingsView() {
  const { profile, updateProfile, scenarios, activeScenarioId, loadScenario, systemStatus } =
    usePranaAir();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Settings className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Household Personalization & System Settings
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All Planner, Commute, Indoor Air, and AI Assistant recommendations adapt immediately to these settings.
            </p>
          </div>
        </div>

        <SettingsProfileForm
          key={JSON.stringify(profile)}
          initialProfile={profile}
          onSave={updateProfile}
        />
      </section>

      {/* Evaluator Scenarios */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Evaluator Sample Scenarios (Live Environmental Fetch)
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => loadScenario(s)}
              className={`rounded-xl border p-4 text-left transition ${
                activeScenarioId === s.id
                  ? "border-emerald-500 bg-emerald-50/50 dark:border-emerald-600 dark:bg-emerald-950/30"
                  : "border-slate-200 hover:border-emerald-400 dark:border-slate-800"
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.title}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{s.subtitle}</p>
              <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Focus: {s.highlight_pillar}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Security & Architecture Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex items-start gap-2.5">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Security, Privacy & AI Provider Configuration
            </p>
            <p>
              Environmental Provider: {systemStatus?.environmental_provider ?? "Open-Meteo Air Quality API"} • AI
              Mode: {systemStatus?.ai.primary_provider ?? "deterministic_fallback"} (
              {systemStatus?.ai.model_name ?? "Deterministic Engine"})
            </p>
            <p>
              All Gemini API keys are stored strictly on the FastAPI backend via environment variables and never
              bundled into frontend JavaScript.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
