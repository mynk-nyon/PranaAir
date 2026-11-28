"use client";

import React, { useEffect, useState } from "react";
import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { usePranaAir } from "@/hooks/usePranaAir";
import { pranaApi } from "@/lib/api";
import type { LocationInfo } from "@/types/prana";

export function LocationPicker() {
  const { location, selectLocation, cities } = usePranaAir();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationInfo[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      pranaApi
        .searchLocations(trimmed)
        .then((res) => {
          if (active) setResults(res.results);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const handleCitySelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const chosen = cities.find((c) => c.id === event.target.value);
    if (chosen) {
      setGeoStatus(null);
      selectLocation(chosen);
    }
  };

  const handleGeolocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("Browser geolocation is unavailable in this environment.");
      return;
    }
    setGeoStatus("Requesting location permission...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus(null);
        selectLocation({
          name: `My Location (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
          city: "Current Coordinates",
          state: "India",
          country: "India",
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
          source: "browser_geolocation",
        });
      },
      (err) => {
        setGeoStatus(
          err.code === 1
            ? "Location permission denied. Select a city or search a locality instead."
            : "Could not determine your GPS coordinates.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const matchedCityId =
    cities.find(
      (c) =>
        Math.abs(c.latitude - location.latitude) < 0.01 &&
        Math.abs(c.longitude - location.longitude) < 0.01,
    )?.id ?? "";

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="city-preset-select" className="sr-only">
          Select Indian city
        </label>
        <div className="relative flex items-center">
          <MapPin
            className="pointer-events-none absolute left-2.5 h-4 w-4 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <select
            id="city-preset-select"
            value={matchedCityId}
            onChange={handleCitySelect}
            className="h-9 rounded-lg border border-slate-300 bg-white pl-8 pr-7 text-xs font-medium text-slate-800 shadow-xs transition focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="" disabled>
              {location.city} ({location.latitude.toFixed(2)}, {location.longitude.toFixed(2)})
            </option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.city} — {c.state}
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <div className="flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                setSearchOpen(true);
                if (next.trim().length < 2) {
                  setResults([]);
                  setSearching(false);
                }
              }}
              placeholder="Search Indian locality..."
              aria-label="Search Indian city or locality"
              className="h-9 w-48 rounded-lg border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none sm:w-56 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear locality search"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  setSearchOpen(false);
                }}
                className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchOpen && query.trim().length >= 2 && (
            <div
              role="listbox"
              aria-label="Locality search results"
              className="absolute left-0 z-40 mt-1.5 max-h-64 w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              {searching && (
                <p className="px-3 py-2 text-xs text-slate-500">Searching Indian localities...</p>
              )}
              {!searching && results.length === 0 && (
                <p className="px-3 py-2 text-xs text-slate-500">
                  No matching Indian localities found for &ldquo;{query}&rdquo;.
                </p>
              )}
              {results.map((item, idx) => (
                <button
                  key={`${item.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    selectLocation(item);
                    setQuery("");
                    setSearchOpen(false);
                    setGeoStatus(null);
                  }}
                  className="flex w-full flex-col rounded-lg px-3 py-2 text-left text-xs transition hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                >
                  <span className="font-medium text-slate-900 dark:text-slate-100">{item.name}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.latitude.toFixed(3)}°N, {item.longitude.toFixed(3)}°E
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleGeolocation}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:text-emerald-300"
          title="Use current browser coordinates with permission"
        >
          <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Use My Location</span>
        </button>
      </div>

      {geoStatus && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300" role="status">
          {geoStatus}
        </p>
      )}
    </div>
  );
}
