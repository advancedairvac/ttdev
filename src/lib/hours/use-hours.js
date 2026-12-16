"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { hoursRevision, loadHours, readHours, subscribeToHours } from "@/lib/hours/client-cache";

const empty = () => null;
const zero = () => 0;

export function useHours(url) {
  const entries = useSyncExternalStore(subscribeToHours, () => readHours(url), empty);
  const revision = useSyncExternalStore(subscribeToHours, hoursRevision, zero);
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState(null);

  useEffect(() => {
    if (!url) return;
    let active = true;
    loadHours(url).catch(() => {
      if (active) setFailure({ url, revision, attempt });
    });
    return () => {
      active = false;
    };
  }, [url, revision, attempt]);

  return {
    entries,
    failed: failure?.url === url && failure.revision === revision && failure.attempt === attempt,
    retry: () => setAttempt((current) => current + 1),
  };
}
