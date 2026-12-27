import { useEffect, useState } from "react";
import type { Listing } from "@/features/listings/data";

type Offers = {
  items: Listing[]; discounts: Listing[]; catalog: Listing[];
  groups: { start: number }[]; asOf: number;
};

export function useActiveOffers(offers: Offers | null) {
  const [time, setNow] = useState(0);
  const now = Math.max(time, offers?.asOf ?? 0);
  useEffect(() => {
    if (!offers) return;
    const ends = offers.catalog.flatMap(row => row.campaignEnd ?? []);
    for (const group of offers.groups) ends.push(group.start);
    if (!ends.length) return;
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      const next = ends.reduce((min, end) => end > time ? Math.min(end, min) : min, Infinity);
      if (Number.isFinite(next)) timer = window.setTimeout(refresh, Math.min(next - time, 2147483647));
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [offers]);
  const current = (row: Listing) => row.campaignEnd == null || row.campaignEnd > now;
  const refreshPrice = (row: Listing) => current(row) ? row : { ...row, oldPrice: undefined };
  return {
    now,
    catalog: offers?.catalog.map(refreshPrice) ?? [],
    cards: offers?.items.map(refreshPrice) ?? [],
    discounts: offers?.discounts.filter(current) ?? [],
  };
}
