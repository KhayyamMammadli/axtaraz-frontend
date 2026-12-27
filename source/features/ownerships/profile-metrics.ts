"use client";

import { useEffect, useRef, useState } from "react";
import { businessViews, validCount as count } from "./profile-metrics-counts";
import type { LocalProfile } from "./profile-card-data";

type Profile = {
  id: number;
  profile_views?: number | null;
  products_views_sum?: number | null;
};

// Local previews have no server ID. Keep their visits separate from published metrics.
export function usePreviewViews(profile?: LocalProfile) {
  const visit = useRef<LocalProfile | undefined>(undefined);
  const [counter, setCounter] = useState<{ profile: LocalProfile; value: number }>();
  useEffect(() => {
    if (!profile) {
      visit.current = undefined;
      return;
    }
    const key = `axtar:preview:${profile}:views`;
    const update = (value: number) => setCounter({ profile, value });
    try {
      const previous = count(Number(window.localStorage.getItem(key))) ?? 0;
      if (visit.current !== profile) {
        const next = Math.min(previous + 1, Number.MAX_SAFE_INTEGER);
        window.localStorage.setItem(key, String(next));
        visit.current = profile;
        update(next);
      }
    } catch { return; }
    function sync(event: StorageEvent) {
      if (event.key === key) update(count(Number(event.newValue)) ?? 0);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [profile]);
  if (!profile || counter?.profile !== profile) return null;
  const text = counter.value.toLocaleString("az-AZ");
  return { text, explanation: `Bu brauzerdə profilə ${text} baxış. Yalnız önbaxış üçün sayılır.` };
}

export function useProfileMetrics(
  { id, profile_views, products_views_sum }: Profile,
  inventoryViews?: number | null,
) {
  const published = Number.isSafeInteger(id) && id > 0;
  return {
    ...(published ? businessViews(profile_views, products_views_sum, inventoryViews) : businessViews(null, null, null)),
  };
}
