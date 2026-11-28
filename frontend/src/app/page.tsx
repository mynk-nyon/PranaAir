"use client";

import React from "react";
import { AppShell } from "@/components/AppShell";
import { AirQualityView } from "@/features/air-quality/AirQualityView";
import { AssistantView } from "@/features/assistant/AssistantView";
import { CommuteAdvisorView } from "@/features/commute/CommuteAdvisorView";
import { IndoorAirView } from "@/features/indoor/IndoorAirView";
import { OverviewView } from "@/features/overview/OverviewView";
import { DailyPlannerView } from "@/features/planner/DailyPlannerView";
import { SettingsView } from "@/features/settings/SettingsView";
import { SustainabilityView } from "@/features/sustainability/SustainabilityView";
import { usePranaAir } from "@/hooks/usePranaAir";

export default function PranaAirPage() {
  const { activeSection } = usePranaAir();

  return (
    <AppShell>
      {activeSection === "overview" && <OverviewView />}
      {activeSection === "air-quality" && <AirQualityView />}
      {activeSection === "daily-planner" && <DailyPlannerView />}
      {activeSection === "smart-commute" && <CommuteAdvisorView />}
      {activeSection === "indoor-air" && <IndoorAirView />}
      {activeSection === "sustainability" && <SustainabilityView />}
      {activeSection === "ai-assistant" && <AssistantView />}
      {activeSection === "settings" && <SettingsView />}
    </AppShell>
  );
}
