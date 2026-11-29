"use client";

import { useEffect, useState } from "react";
import { ApiRequestError } from "@/lib/api";

interface AsyncDataResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Shared client-side async resource hook with request-key-derived loading state,
 * optional debounce, and automatic stale-response cancellation.
 */
export function useAsyncData<T>(
  requestKey: string,
  fetcher: () => Promise<T>,
  options?: { enabled?: boolean; debounceMs?: number; fallbackError?: string },
): AsyncDataResult<T> {
  const enabled = options?.enabled ?? true;
  const debounceMs = options?.debounceMs ?? 0;
  const fallbackError = options?.fallbackError ?? "Failed to load requested data.";

  const [state, setState] = useState<{
    completedKey: string;
    data: T | null;
    error: string | null;
  }>({
    completedKey: "",
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!enabled || !requestKey) return;
    let active = true;

    const execute = () => {
      fetcher()
        .then((res) => {
          if (active) {
            setState({ completedKey: requestKey, data: res, error: null });
          }
        })
        .catch((err: unknown) => {
          if (active) {
            setState((prev) => ({
              completedKey: requestKey,
              data: prev.data,
              error: err instanceof ApiRequestError ? err.message : fallbackError,
            }));
          }
        });
    };

    if (debounceMs > 0) {
      const timer = setTimeout(execute, debounceMs);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }

    execute();
    return () => {
      active = false;
    };
  }, [requestKey, enabled, debounceMs, fallbackError, fetcher]);

  return {
    data: state.data,
    loading: Boolean(enabled && requestKey && state.completedKey !== requestKey),
    error: state.error,
  };
}
