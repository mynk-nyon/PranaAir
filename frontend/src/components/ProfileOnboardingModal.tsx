"use client";

import React, { useEffect, useRef, useState } from "react";
import { UserCheck, X } from "lucide-react";
import { HouseholdProfileFields } from "@/components/HouseholdProfileFields";
import { usePranaAir } from "@/hooks/usePranaAir";
import type { HouseholdProfile } from "@/types/prana";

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
      <HouseholdProfileFields idPrefix="modal" value={draft} onChange={setDraft} />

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
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOnboardingOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOnboardingOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOnboardingOpen, setOnboardingOpen]);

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
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Only practical routine context is used—no sensitive personal or medical data is collected.
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setOnboardingOpen(false)}
            aria-label="Close personalization dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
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
