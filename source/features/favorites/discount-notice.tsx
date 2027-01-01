"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Listing } from "@/features/listings/data";
import { newDeals, readSavedAt } from "./price-alerts";
import styles from "./favorites.module.css";

export function DiscountNotice({ items, owner }: { items: Listing[]; owner?: number }) {
  const [state, setState] = useState<{ saved: Record<string, number>; now: number }>();
  useEffect(() => { setState({ saved: readSavedAt(owner), now: Date.now() }); }, [owner, items]);
  const rows = state ? newDeals(items, state.saved, state.now) : [];
  const end = Math.min(...rows.map(row => row.campaignEnd!));
  useEffect(() => {
    if (!Number.isFinite(end)) return;
    const timer = setTimeout(() => setState(current => current && { ...current, now: Date.now() }), Math.max(0, end - Date.now()));
    return () => clearTimeout(timer);
  }, [end]);
  if (!rows.length) return null;
  return <div className={styles.priceAlerts} role="status">
    <strong>Seçdiyiniz {rows.length > 1 ? rows.length + " elanın" : "elanın"} qiyməti düşüb</strong>
    {rows.map(row => <Link key={row.id} href={(row.slug.startsWith("sample-") ? "/sample-ad/" : "/ad/") + row.slug}>
      {row.title} · <s>{row.oldPrice}</s> → <b>{row.price}</b>
    </Link>)}
  </div>;
}
