"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoadingSpinner } from "@/components/loading-spinner";
import { BusinessPackageDialog } from "../payments/service-dialogs";
import { BusinessRevision } from "./business-revision";
import type { Ownership } from "./api";
import styles from "./business-edit.module.css";

type Business = {
  id: number; title: string; status: string; slogan: string | null; description: string | null; mobile_number: string | null;
  subdomain: string | null; template: string | null; category: string | null; active_menu_links: string[]; work_days: (number | string)[];
  socials: { instagram?: string | null; facebook?: string | null; x?: string | null; telegram?: string | null; youtube?: string | null };
  package: { id: number | null; title: string | null; status: string | null; ends_at: string | null } | null;
  listings: { limit: number | null; added: number; remaining: number | null } | null;
};

/** Dashboard of the package: end date, listings added and listings left (the API counts them, nothing is added up here) */
function Dashboard({ business, retry }: { business: Business; retry: () => void }) {
  const [choosing, setChoosing] = useState(false);
  const active = business.package?.status === "active";
  const listings = business.listings;
  return <div className={styles.dashboard}>
    <div className={`${styles.stat} ${active ? styles.statGood : styles.statBad}`}>
      <span>Paket</span>
      <strong>{business.package?.title ?? "Paket yoxdur"}<span className={`${styles.badge} ${active ? styles.badgeActive : styles.badgeOff}`}>{active ? "Aktiv" : "Aktiv deyil"}</span></strong>
    </div>
    <div className={`${styles.stat} ${active ? "" : styles.statBad}`}>
      <span>Paketin bitmə vaxtı</span>
      <strong>{active && business.package?.ends_at ? business.package.ends_at : "—"}</strong>
    </div>
    <div className={styles.stat}>
      <span>Əlavə edilmiş elan sayı</span>
      <strong>{listings ? listings.added : "—"}</strong>
      {listings?.limit != null && <small>Paketin limiti: {listings.limit}</small>}
    </div>
    <div className={`${styles.stat} ${listings?.remaining === 0 ? styles.statWarn : styles.statGood}`}>
      <span>Qalan elan sayı</span>
      <strong>{listings?.remaining ?? "—"}</strong>
      {active && listings?.remaining == null && <button type="button" onClick={retry}>Qalığı yenidən yoxla</button>}
      {listings?.limit != null && <small>{listings.limit} − {listings.added}</small>}
    </div>
    <div className={styles.dashboardNote}>
      <span>{active
        ? "Paket dəyişəndə mövcud elanlarınız öz müddəti bitənədək qalır. Yeni limiti və qiyməti ödənişdən əvvəl yoxlayın."
        : "Paket aktiv deyil. Bu biznes üçün paket və müddət seçin."}</span>
      <button type="button" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
        {active ? "Paketi dəyiş" : business.package?.id ? "Paketi yenilə" : "Paket seç"}
      </button>
    </div>
    {choosing && <BusinessPackageDialog business={business} onClose={() => setChoosing(false)} onPaid={retry}/>}
  </div>;
}

export function BusinessEdit({ id, source }: { id: string; source: Ownership | null }) {
  const [attempt, setAttempt] = useState(0);
  const [business, setBusiness] = useState<Business>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetch("/api/my/ownerships/" + id, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok || result.success !== true || String(result.data?.id) !== id) throw new Error();
        if (!controller.signal.aborted) setBusiness(result.data);
      })
      .catch(() => { if (!controller.signal.aborted) setError("Biznes yüklənmədi."); });
    return () => controller.abort();
  }, [attempt, id]);
  const retry = () => setAttempt(n => n + 1);
  if (error) return <p role="alert">{error} <button onClick={retry}>Yenidən yoxla</button></p>;
  if (!business || String(business.id) !== id) return <LoadingSpinner label="Biznes yüklənir" size="page"/>;
  return <>
    <div className="page-shell">
      <Link href="/account/businesses">← Bizneslərim</Link>
      <Dashboard business={business} retry={retry}/>
    </div>
    {business.status === "active" && source
      ? <BusinessRevision business={source} fromAccount/>
      : <p className="page-shell">Redaktə üçün aktiv biznes səhifəsi tələb olunur.</p>}
  </>;
}
