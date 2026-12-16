import { useEffect, useState } from "react";
import type { Listing } from "@/features/listings/data";

type Offers = { items: Listing[]; discounts: Listing[] };

export function useActiveOffers(offers: Offers | null) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!offers) return;
    const ends = [...offers.items, ...offers.discounts].flatMap(row => row.campaignEnd ?? []);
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
  return {
    cards: offers?.items.map(row => current(row) ? row : { ...row, oldPrice: undefined }) ?? [],
    discounts: offers?.discounts.filter(current) ?? [],
  };
}
