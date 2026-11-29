"use client";

import React, { useEffect, useId, useRef, useState } from "react";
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
  const [activeIndex, setActiveIndex] = useState(-1);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      pranaApi
        .searchLocations(trimmed)
        .then((res) => {
          if (active) {
            setResults(res.results);
            setActiveIndex(res.results.length > 0 ? 0 : -1);
          }
        })
        .catch(() => {
          if (active) {
            setResults([]);
            setActiveIndex(-1);
          }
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

  // Dismiss locality dropdown when clicking outside
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const chooseLocality = (item: LocationInfo) => {
    selectLocation(item);
    setQuery("");
    setResults([]);
    setActiveIndex(-1);
    setSearchOpen(false);
    setGeoStatus(null);
  };

  const handleComboboxKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchOpen || results.length === 0) {
      if (event.key === "Escape") setSearchOpen(false);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (event.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      chooseLocality(results[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setSearchOpen(false);
    }
  };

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

  const isDropdownVisible = searchOpen && query.trim().length >= 2;
  const activeOptionId =
    isDropdownVisible && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center">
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
            className="h-9 rounded-lg border border-slate-300 bg-white pl-8 pr-7 text-xs font-medium text-slate-800 shadow-xs transition focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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

        <div ref={containerRef} className="relative">
          <div className="flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={isDropdownVisible}
              aria-controls={listboxId}
              aria-activedescendant={activeOptionId}
              aria-label="Search Indian city or locality"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={handleComboboxKeyDown}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                setSearchOpen(true);
                if (next.trim().length < 2) {
                  setResults([]);
                  setActiveIndex(-1);
                  setSearching(false);
                }
              }}
              placeholder="Search Indian locality..."
              className="h-9 w-48 rounded-lg border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 sm:w-56 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear locality search"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  setActiveIndex(-1);
                  setSearchOpen(false);
                }}
                className="absolute right-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {isDropdownVisible && (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Locality search results"
              className="absolute left-0 z-40 mt-1.5 max-h-64 w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              {searching && (
                <p className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  Searching Indian localities...
                </p>
              )}
              {!searching && results.length === 0 && (
                <p className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  No matching Indian localities found for &ldquo;{query}&rdquo;.
                </p>
              )}
              {results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={`${item.name}-${idx}`}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => chooseLocality(item)}
                    className={`flex w-full flex-col rounded-lg px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? "bg-emerald-100 text-emerald-950 dark:bg-emerald-950/70 dark:text-emerald-100"
                        : "hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    }`}
                  >
                    <span className="font-medium text-slate-900 dark:text-slate-100">{item.name}</span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-300">
                      {item.latitude.toFixed(3)}°N, {item.longitude.toFixed(3)}°E
                    </span>
                  </button>
                );
              })}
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
          <span className="sr-only sm:hidden">Use my browser location</span>
        </button>
      </div>

      {geoStatus && (
        <p className="text-[11px] text-amber-800 dark:text-amber-300" role="status" aria-live="polite">
          {geoStatus}
        </p>
      )}
    </div>
  );
}
