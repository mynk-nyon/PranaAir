"use client";

import React from "react";
import { COMMUTE_LABELS, PROFILE_LABELS } from "@/lib/aqiStyles";
import type {
  CommuteMethod,
  HouseholdProfile,
  OutdoorFrequency,
  ProfileType,
} from "@/types/prana";

interface HouseholdProfileFieldsProps {
  idPrefix: string;
  value: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

/**
 * Shared accessible form fields for household personalization across onboarding and settings.
 */
export function HouseholdProfileFields({
  idPrefix,
  value,
  onChange,
}: HouseholdProfileFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label
          htmlFor={`${idPrefix}-profile-type`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Household / Lifestyle Profile
        </label>
        <select
          id={`${idPrefix}-profile-type`}
          value={value.profile_type}
          onChange={(e) => onChange({ ...value, profile_type: e.target.value as ProfileType })}
          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {Object.entries(PROFILE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-commute`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Typical Commute Method
        </label>
        <select
          id={`${idPrefix}-commute`}
          value={value.commute_method}
          onChange={(e) => onChange({ ...value, commute_method: e.target.value as CommuteMethod })}
          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {Object.entries(COMMUTE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-distance`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          One-Way Commute Distance (km)
        </label>
        <input
          id={`${idPrefix}-distance`}
          type="number"
          min={0}
          max={150}
          step={0.5}
          value={value.commute_distance_km_one_way}
          onChange={(e) =>
            onChange({
              ...value,
              commute_distance_km_one_way: Math.max(0, Number(e.target.value) || 0),
            })
          }
          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-schedule`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Work / School Schedule
        </label>
        <input
          id={`${idPrefix}-schedule`}
          type="text"
          value={value.work_schedule}
          onChange={(e) => onChange({ ...value, work_schedule: e.target.value })}
          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-outdoor`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Outdoor Activity Frequency
        </label>
        <select
          id={`${idPrefix}-outdoor`}
          value={value.outdoor_frequency}
          onChange={(e) =>
            onChange({ ...value, outdoor_frequency: e.target.value as OutdoorFrequency })
          }
          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="minimal">Minimal outdoor time</option>
          <option value="moderate">Moderate daily errands/walks</option>
          <option value="daily_active">Daily outdoor training / active</option>
        </select>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-size`}
          className="block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          Approximate Household Size
        </label>
        <input
          id={`${idPrefix}-size`}
          type="number"
          min={1}
          max={20}
          value={value.household_size}
          onChange={(e) =>
            onChange({ ...value, household_size: Math.max(1, Number(e.target.value) || 1) })
          }
          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <div className="flex items-end pb-2">
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={value.has_air_purifier}
            onChange={(e) => onChange({ ...value, has_air_purifier: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          HEPA Air Purifier Available at Home
        </label>
      </div>
    </div>
  );
}
