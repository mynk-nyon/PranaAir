"use client";

import React, { useState } from "react";
import { UserCheck, X } from "lucide-react";
import { usePranaAir } from "@/hooks/usePranaAir";
import { COMMUTE_LABELS, PROFILE_LABELS } from "@/lib/aqiStyles";
import type { CommuteMethod, HouseholdProfile, OutdoorFrequency, ProfileType } from "@/types/prana";

function ProfileOnboardingForm({
  initialProfile,
  onSave,
  onCancel,
}: {
  initialProfile: HouseholdProfile;
  onSave: (next: HouseholdProfile) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<HouseholdProfile>(initialProfile);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
  };

  return (
    <form onSubmit={handleSave} className="mt-5 space-y-4">
      <div>
        <label htmlFor="modal-profile-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Household / Lifestyle Profile
        </label>
        <select
          id="modal-profile-type"
          value={draft.profile_type}
          onChange={(e) => setDraft({ ...draft, profile_type: e.target.value as ProfileType })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {Object.entries(PROFILE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="modal-commute" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Typical Commute Method
          </label>
          <select
            id="modal-commute"
            value={draft.commute_method}
            onChange={(e) => setDraft({ ...draft, commute_method: e.target.value as CommuteMethod })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {Object.entries(COMMUTE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="modal-distance" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            One-Way Commute (km)
          </label>
          <input
            id="modal-distance"
            type="number"
            min={0}
            max={150}
            step={0.5}
            value={draft.commute_distance_km_one_way}
            onChange={(e) =>
              setDraft({
                ...draft,
                commute_distance_km_one_way: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="modal-schedule" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Work / School Schedule
          </label>
          <input
            id="modal-schedule"
            type="text"
            value={draft.work_schedule}
            onChange={(e) => setDraft({ ...draft, work_schedule: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="modal-outdoor" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Outdoor Activity Frequency
          </label>
          <select
            id="modal-outdoor"
            value={draft.outdoor_frequency}
            onChange={(e) =>
              setDraft({ ...draft, outdoor_frequency: e.target.value as OutdoorFrequency })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="minimal">Minimal outdoor time</option>
            <option value="moderate">Moderate daily errands/walks</option>
            <option value="daily_active">Daily outdoor training / active</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="modal-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Approximate Household Size
          </label>
          <input
            id="modal-size"
            type="number"
            min={1}
            max={20}
            value={draft.household_size}
            onChange={(e) =>
              setDraft({ ...draft, household_size: Math.max(1, Number(e.target.value) || 1) })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={draft.has_air_purifier}
              onChange={(e) => setDraft({ ...draft, has_air_purifier: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            HEPA Air Purifier Available at Home
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
        >
          Apply Personalization
        </button>
      </div>
    </form>
  );
}

export function ProfileOnboardingModal() {
  const { profile, updateProfile, isOnboardingOpen, setOnboardingOpen } = usePranaAir();

  if (!isOnboardingOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="onboarding-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Personalize Your Household Profile
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Only practical routine context is used—no sensitive personal or medical data is collected.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOnboardingOpen(false)}
            aria-label="Close personalization dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ProfileOnboardingForm
          key={JSON.stringify(profile)}
          initialProfile={profile}
          onSave={(next) => {
            updateProfile(next);
            setOnboardingOpen(false);
          }}
          onCancel={() => setOnboardingOpen(false)}
        />
      </div>
    </div>
  );
}
