"use client";
import { useEffect, useState } from "react";
import type { Listing } from "./data";
import { currentServices } from "./listing-services";

export function useListingServices({ services, level }: Listing) {
  const [now, setNow] = useState<number>();
  // Resolve clock-dependent dates after hydration, using the same markup on both sides.
  const { levels, next } = currentServices(services, level, now ?? 0);
  useEffect(() => {
    if (!services?.length) return;
    if (!now) { setNow(Date.now()); return; }
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2_147_483_647, Math.max(0, next - Date.now())));
    return () => clearTimeout(timer);
  }, [services, next, now]);
  // On first paint an end-only window may already have expired.
  return now === undefined && services?.length
    ? currentServices(services.filter(row => row.startsAt === undefined && row.endsAt === undefined), level, 0).levels
    : levels;
}
