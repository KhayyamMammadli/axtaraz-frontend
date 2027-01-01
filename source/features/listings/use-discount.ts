"use client";

import { useEffect, useState } from "react";
import type { Listing } from "./data";

export function useDeadline(end?: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!end || !Number.isFinite(end)) return;
    const refresh = () => setNow(Date.now());
    const timer = window.setTimeout(refresh, Math.max(0, end - Date.now()));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [end]);
  return now;
}

export function useDiscount(listing: Listing) {
  const now = useDeadline(listing.campaignEnd);
  return listing.campaignEnd && listing.campaignEnd <= now ? { ...listing, oldPrice: undefined, discountPercent: undefined } : listing;
}

export function discountLabel(rate: number) {
  return new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 1 }).format(rate) + "% endirim";
}
