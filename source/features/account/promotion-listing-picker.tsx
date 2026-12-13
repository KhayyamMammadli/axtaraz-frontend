"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ImageIcon } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import type { Listing } from "@/features/listings/data";
import { PromoteListingDialog } from "@/features/payments/service-dialogs";
import styles from "./promotion-listing-picker.module.css";

export function PromotionListingPicker() {
  const [items, setItems] = useState<Listing[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Listing | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`/api/my/ads?status=ACTIVE&page=${page}`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data?.items)) {
          throw new Error(payload.message || "Elanlar yüklənmədi.");
        }
        if (controller.signal.aborted) return;
        setItems(payload.data.items);
        setLastPage(payload.data.meta?.last_page || 1);
      })
      .catch(reason => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Elanlar yüklənmədi.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, attempt]);

  return <section className={`page-shell ${styles.page}`} aria-labelledby="promotion-picker-title">
    <header className={styles.heading}>
      <h1 id="promotion-picker-title">Aktiv elanı seç</h1>
      <Link href="/account/listings">Elanlarım</Link>
    </header>
    {loading ? <LoadingSpinner label="Aktiv elanlar yüklənir" size="page"/> : error ? (
      <p className={styles.message} role="alert">
        {error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button>
      </p>
    ) : items.length ? <>
      <ul className={styles.list}>
        {items.map(item => (
          <li key={item.id}>
            <button type="button" onClick={() => setSelected(item)}>
              <span className={styles.thumbnail}>{item.image ? <img src={item.image} alt="" loading="lazy"/> : <ImageIcon size={20} aria-hidden="true"/>}</span>
              <span className={styles.item}>
                <strong>{item.title}</strong>
                <span>Elan № {item.id}{item.price && <> · {item.price}</>}</span>
              </span>
              <ArrowRight size={18} aria-hidden="true"/>
            </button>
          </li>
        ))}
      </ul>
      {lastPage > 1 && <nav className={styles.pagination} aria-label="Aktiv elanların səhifələri">
        <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Əvvəlki</button>
        <span>{page} / {lastPage}</span>
        <button type="button" disabled={page >= lastPage} onClick={() => setPage(value => value + 1)}>Növbəti</button>
      </nav>}
    </> : <div className={styles.empty}>
      <p>Aktiv elanınız yoxdur.</p>
      <Link href="/ad/create">Elan yerləşdir <ArrowRight size={17} aria-hidden="true"/></Link>
    </div>}
    {selected && <PromoteListingDialog listing={selected} onClose={() => setSelected(null)} onPaid={() => setAttempt(value => value + 1)}/>}
  </section>;
}
