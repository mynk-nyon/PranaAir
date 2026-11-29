"use client";

import React, { useState } from "react";
import { CheckCircle2, Settings, Shield, Sparkles } from "lucide-react";
import { HouseholdProfileFields } from "@/components/HouseholdProfileFields";
import { usePranaAir } from "@/hooks/usePranaAir";
import type { HouseholdProfile } from "@/types/prana";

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
    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
      <HouseholdProfileFields idPrefix="set" value={form} onChange={setForm} />

      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
        >
          Save Household Profile
        </button>
        {savedBanner && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
          >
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
              Household Personalization &amp; System Settings
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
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
          <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Evaluator Sample Scenarios (Live Environmental Fetch)
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={activeScenarioId === s.id}
              onClick={() => loadScenario(s)}
              className={`rounded-xl border p-4 text-left transition ${
                activeScenarioId === s.id
                  ? "border-emerald-500 bg-emerald-50/50 dark:border-emerald-600 dark:bg-emerald-950/30"
                  : "border-slate-200 hover:border-emerald-400 dark:border-slate-800"
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.title}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{s.subtitle}</p>
              <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Focus: {s.highlight_pillar}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Security & Architecture Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <div className="flex items-start gap-2.5">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Security, Privacy &amp; AI Provider Configuration
            </p>
            <p>
              Environmental Provider: {systemStatus?.environmental_provider ?? "Open-Meteo Air Quality API"} • AI
              Mode: {systemStatus?.ai.primary_provider ?? "deterministic_fallback"} (
              {systemStatus?.ai.model_name ?? "Deterministic Engine"})
            </p>
            <p>
              All Gemini API keys are stored strictly on the backend via server-side environment variables and never
              bundled into frontend JavaScript.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
