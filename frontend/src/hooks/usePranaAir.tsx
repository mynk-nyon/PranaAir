"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ApiRequestError, pranaApi } from "@/lib/api";
import {
  calculateSustainabilityImpact,
  DEFAULT_SUSTAINABILITY_INPUT,
} from "@/lib/sustainability";
import type {
  AirQualitySnapshot,
  CityPreset,
  EvaluatorScenario,
  HouseholdProfile,
  LocationInfo,
  NavSection,
  SustainabilityInput,
  SustainabilityMetrics,
  SystemStatus,
} from "@/types/prana";

const DEFAULT_LOCATION: LocationInfo = {
  name: "New Delhi (Connaught Place)",
  city: "Delhi",
  state: "Delhi NCR",
  country: "India",
  latitude: 28.6139,
  longitude: 77.209,
  timezone: "Asia/Kolkata",
  source: "preset",
};

const DEFAULT_PROFILE: HouseholdProfile = {
  profile_type: "general_household",
  commute_method: "metro_rail",
  work_schedule: "09:00 - 18:00",
  outdoor_frequency: "moderate",
  has_air_purifier: false,
  household_size: 3,
  commute_distance_km_one_way: 12,
  budget_preference: "balanced",
  notes: "",
};

const PROFILE_STORAGE_KEY = "pranaair_household_profile_v1";
const SUSTAINABILITY_STORAGE_KEY = "pranaair_sustainability_input_v1";
const THEME_STORAGE_KEY = "pranaair_theme_v1";

interface PranaAirContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  location: LocationInfo;
  selectLocation: (loc: LocationInfo) => void;
  cities: CityPreset[];
  scenarios: EvaluatorScenario[];
  activeScenarioId: string | null;
  loadScenario: (scenario: EvaluatorScenario) => void;
  profile: HouseholdProfile;
  updateProfile: (next: HouseholdProfile) => void;
  isOnboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  airQuality: AirQualitySnapshot | null;
  aqLoading: boolean;
  aqError: string | null;
  refreshAirQuality: () => void;
  sustainabilityInput: SustainabilityInput;
  setSustainabilityInput: (next: SustainabilityInput) => void;
  sustainabilityMetrics: SustainabilityMetrics;
  systemStatus: SystemStatus | null;
  theme: "light" | "dark";
  toggleTheme: () => void;
}

const PranaAirContext = createContext<PranaAirContextValue | null>(null);

export function PranaAirProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [location, setLocation] = useState<LocationInfo>(DEFAULT_LOCATION);
  const [cities, setCities] = useState<CityPreset[]>([]);
  const [scenarios, setScenarios] = useState<EvaluatorScenario[]>([]);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [isOnboardingOpen, setOnboardingOpen] = useState(false);

  const [refreshNonce, setRefreshNonce] = useState(0);
  const requestKey = `${location.latitude}:${location.longitude}:${location.timezone}:${refreshNonce}`;

  const [aqState, setAqState] = useState<{
    completedKey: string;
    snapshot: AirQualitySnapshot | null;
    error: string | null;
  }>({ completedKey: "", snapshot: null, error: null });

  const [sustainabilityInput, setSustainabilityInputState] = useState<SustainabilityInput>(
    DEFAULT_SUSTAINABILITY_INPUT,
  );
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Restore non-sensitive UI preferences asynchronously after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
        if (savedProfile) {
          const parsed = JSON.parse(savedProfile) as Partial<HouseholdProfile>;
          setProfile((prev) => ({ ...prev, ...parsed }));
        }
        const savedSust = window.localStorage.getItem(SUSTAINABILITY_STORAGE_KEY);
        if (savedSust) {
          const parsed = JSON.parse(savedSust) as Partial<SustainabilityInput>;
          setSustainabilityInputState((prev) => ({ ...prev, ...parsed }));
        }
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === "dark" || savedTheme === "light") {
          setTheme(savedTheme);
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Load curated cities, scenarios, and backend AI capability status
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      pranaApi.getCities(),
      pranaApi.getScenarios(),
      pranaApi.getSystemStatus(),
    ]).then(([citiesRes, scenariosRes, statusRes]) => {
      if (!active) return;
      if (citiesRes.status === "fulfilled") setCities(citiesRes.value);
      if (scenariosRes.status === "fulfilled") setScenarios(scenariosRes.value);
      if (statusRes.status === "fulfilled") setSystemStatus(statusRes.value);
    });
    return () => {
      active = false;
    };
  }, []);

  // Fetch live Open-Meteo environmental data whenever location or refreshNonce changes
  useEffect(() => {
    let active = true;

    pranaApi
      .getAirQuality(location)
      .then((snapshot) => {
        if (!active) return;
        setAqState({ completedKey: requestKey, snapshot, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof ApiRequestError
            ? err.message
            : "Failed to load live environmental readings.";
        setAqState({ completedKey: requestKey, snapshot: null, error: msg });
      });

    return () => {
      active = false;
    };
  }, [location, requestKey]);

  const aqLoading = aqState.completedKey !== requestKey;
  const airQuality = aqState.snapshot;
  const aqError = aqState.error;

  const selectLocation = useCallback((loc: LocationInfo) => {
    setActiveScenarioId(null);
    setLocation(loc);
  }, []);

  const updateProfile = useCallback((next: HouseholdProfile) => {
    setProfile(next);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadScenario = useCallback(
    (scenario: EvaluatorScenario) => {
      setActiveScenarioId(scenario.id);
      updateProfile(scenario.profile);
      setLocation(scenario.location);
    },
    [updateProfile],
  );

  const setSustainabilityInput = useCallback((next: SustainabilityInput) => {
    setSustainabilityInputState(next);
    try {
      window.localStorage.setItem(SUSTAINABILITY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshAirQuality = useCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const sustainabilityMetrics = useMemo(
    () => calculateSustainabilityImpact(sustainabilityInput),
    [sustainabilityInput],
  );

  const value = useMemo<PranaAirContextValue>(
    () => ({
      activeSection,
      setActiveSection,
      location,
      selectLocation,
      cities,
      scenarios,
      activeScenarioId,
      loadScenario,
      profile,
      updateProfile,
      isOnboardingOpen,
      setOnboardingOpen,
      airQuality,
      aqLoading,
      aqError,
      refreshAirQuality,
      sustainabilityInput,
      setSustainabilityInput,
      sustainabilityMetrics,
      systemStatus,
      theme,
      toggleTheme,
    }),
    [
      activeSection,
      location,
      selectLocation,
      cities,
      scenarios,
      activeScenarioId,
      loadScenario,
      profile,
      updateProfile,
      isOnboardingOpen,
      airQuality,
      aqLoading,
      aqError,
      refreshAirQuality,
      sustainabilityInput,
      setSustainabilityInput,
      sustainabilityMetrics,
      systemStatus,
      theme,
      toggleTheme,
    ],
  );

  return <PranaAirContext.Provider value={value}>{children}</PranaAirContext.Provider>;
}

export function usePranaAir(): PranaAirContextValue {
  const ctx = useContext(PranaAirContext);
  if (!ctx) {
    throw new Error("usePranaAir must be used inside PranaAirProvider");
  }
  return ctx;
}
