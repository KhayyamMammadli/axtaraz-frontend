"use client";
import { useEffect, useState } from "react";
import type { Listing } from "./data";
import { currentServices, showBrand } from "./listing-services";

export function useListingServices({ services, level, business }: Listing) {
  const [now, setNow] = useState<number>();
  // Resolve clock-dependent dates after hydration, using the same markup on both sides.
  const current = currentServices(services, level, now ?? 0);
  const end = business?.brandUntil;
  const next = Math.min(current.next, end !== undefined && end > (now ?? 0) ? end : Infinity);
  useEffect(() => {
    if (!services?.length && end === undefined) return;
    if (!now) { setNow(Date.now()); return; }
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2_147_483_647, Math.max(0, next - Date.now())));
    return () => clearTimeout(timer);
  }, [services, next, now, end]);
  // On first paint an end-only window may already have expired.
  const levels = now === undefined && services?.length
    ? currentServices(services.filter(row => row.startsAt === undefined && row.endsAt === undefined), level, 0).levels
    : current.levels;
  return { levels, business: showBrand(end, now) ? business : undefined };
}
