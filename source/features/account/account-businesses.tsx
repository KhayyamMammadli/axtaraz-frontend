"use client";

import { useSession } from "@/features/auth/session";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useState } from "react";
import Link from "next/link";
import { businessPath } from "@/features/ownerships/business-address";
import { ChartColumn, ChevronDown, MessageSquareText, EyeOff, Pencil, Plus, Star, Store } from "lucide-react";
import { BusinessPackageDialog, ChosenBusinessDialog } from "@/features/payments/service-dialogs";
import { BusinessRemovalRequest } from "@/features/ownerships/business-removal-request";
import { LetterPreviewButton } from "@/features/ownerships/letter-preview-button";
import { ProfileCardButton } from "@/features/ownerships/profile-card-button";
import { OwnerClicksDialog } from "@/features/ownerships/owner-clicks";
import { OwnerReviewsDialog } from "@/features/ownerships/owner-reviews";
import { accountJson } from "@/features/auth/account-scope";
import type { Ownership } from "@/features/ownerships/api";
import { BusinessPackageIcon } from "@/features/ownerships/business-package-icon";
import { findBusinessPackageLook } from "@/features/ownerships/business-plans";

import { publicationLabel, visibleBusinesses } from "./author-content";
import styles from "./author-content.module.css";

function endDate(raw: string) {
  return raw.replace(/^(\d{4})-(\d{2})-(\d{2})/, "$3.$2.$1");
}

function BusinessIdentity({ business }: { business: Ownership }) {
  const [failed, setFailed] = useState(false);
  const image = business.images?.[0] || business.main_image || business.main_image_full || business.cover_image;
  return <div className={styles.identity}>
    <span className={styles.picture}>{image && !failed
      ? <img src={image} alt="" loading="lazy" onError={() => setFailed(true)}/>
      : business.title.slice(0, 1).toLocaleUpperCase("az")}</span>
    <div>
      <span className={styles.status} data-state={business.status}>{publicationLabel(business.status)}</span>
      <h3>{business.status === "active" ? <Link prefetch={false} href={businessPath(business)}>{business.title}</Link> : business.title}</h3>
      {business.category?.title && <p>{business.category.title}</p>}
    </div>
  </div>;
}

function PackageState({ business }: { business: Ownership }) {
  const state = business.package;
  const active = state?.status === "active";
  const label = !state?.id ? "Paket seçilməyib" : active ? "Aktiv" : state.status === "finished" ? "Müddəti bitib" : "Aktiv deyil";
  return <div className={styles.package}>
    <BusinessPackageIcon tier={findBusinessPackageLook(state?.title)?.tier} size={17}/>
    <div>{state?.id ? (state.title || "Paket") + " · " : ""}{label}
      {active && state.ends_at && <small>Bitmə tarixi · {endDate(state.ends_at)}</small>}
    </div>
    {business.chosen?.active && <><Star size={16}/><div>Seçilmiş biznes
      {business.chosen.ends_at && <small>Bitmə tarixi · {endDate(business.chosen.ends_at)}</small>}</div></>}
  </div>;
}

export function AccountBusinesses({ listView }: { listView: boolean }) {
  const { customer, loading, error } = useSession();
  if (loading) return <LoadingSpinner label="Hesab yoxlanılır"/>;
  if (!customer || error) return <p role="alert">{error || "Bizneslərə baxmaq üçün daxil olun."}</p>;
  return <BusinessDashboard key={customer.id} listView={listView}/>;
}

function BusinessDashboard({ listView }: { listView: boolean }) {
  const [businesses, setBusinesses] = useState<Ownership[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    void accountJson("/api/my/ownerships?view=businesses", { signal: controller.signal }).then(({ response, payload }) => {
      if (!response.ok || payload?.success !== true || !Array.isArray(payload.data)) throw new Error(payload?.message || "Bizneslər yüklənmədi.");
      if (!controller.signal.aborted) setBusinesses(payload.data);
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(error.message || "Bizneslər yüklənmədi.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);
  const [hidden, setHidden] = useState<ReadonlySet<number>>(() => new Set());
  const [paying, setPaying] = useState<Ownership | null>(null);
  const [choosing, setChoosing] = useState<Ownership | null>(null);
  const [panel, setPanel] = useState<{ kind: "clicks" | "reviews"; business: Ownership }>();
  const visible = visibleBusinesses(businesses, hidden);
  return <div className={styles.panel}>
    <div className={styles.header}>
      <span>{!loading && !loadError && businesses.length > 0 ? businesses.length + " biznes" : ""}</span>
      <Link prefetch={false} href="/ownerships/create"><Plus size={17}/>Yeni biznes</Link>
    </div>
    {loading ? <LoadingSpinner label="Bizneslər yüklənir" size="page"/> : loadError ? <div role="alert" className={styles.error}>{loadError}
      <button type="button" onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>Yenidən cəhd et</button>
    </div> : !businesses.length ? <div className={styles.empty}>
      <Store size={32}/><h2>Hələ biznes yoxdur</h2><p>İlk profilinizi “Yeni biznes” düyməsi ilə yaradın.</p>
    </div> : <>
      {visible.length < businesses.length && <div className={styles.note} role="status">
        {businesses.length-visible.length} biznes müvəqqəti gizlədilib. <button type="button" onClick={()=>setHidden(new Set())}>Hamısını yenidən göstər</button>
      </div>}
      <div className={styles.grid} data-list={listView}>
        {visible.map(business => {
          const active = business.status === "active";
          return <article key={business.id} className={styles.business}>
            <BusinessIdentity business={business}/>
            <PackageState business={business}/>
            <div className={styles.actions}>
              {active && <Link prefetch={false} href={`/ownerships/${business.id}/edit`} aria-label={business.title + " — redaktə et"}><Pencil size={16}/>Redaktə et</Link>}
              <details className={styles.more}>
                <summary aria-label={business.title + " — daha çox"}>Daha çox <ChevronDown size={16}/></summary>
                <div className={styles.tools}>
                  {business.slogan && <p>{business.slogan}</p>}
                  {business.mobile_number && <a href={`tel:${business.mobile_number.replace(/\s/g,"")}`}>{business.mobile_number}</a>}
                  {!!business.work_day_names?.length && <p>İş günləri · {business.work_day_names.join(", ")}</p>}
                  {active && <Link prefetch={false} href={businessPath(business)}>Biznes profilinə bax</Link>}
                  <button type="button" onClick={() => setPaying(business)}><BusinessPackageIcon size={17}/>
                    {business.package?.status === "active" ? "Paketi dəyiş" : business.package?.status === "finished" ? "Paketi yenilə" : "Paket seç"}
                  </button>
                  {active && <button type="button" onClick={() => setChoosing(business)}><Star size={16}/>{business.chosen?.active ? "Seçilmiş müddətini uzat" : "Seçilmiş et"}</button>}
                  <button type="button" onClick={() => setPanel({ kind: "clicks", business })}><ChartColumn size={16}/>Statistika</button>
                  <button type="button" onClick={() => setPanel({ kind: "reviews", business })}><MessageSquareText size={16}/>Rəylər</button>
                  <ProfileCardButton business={business} editor/>
                  {active && business.id > 0 && <LetterPreviewButton businessTitle={business.title}/>}
                  <button type="button" onClick={() => setHidden(current => new Set(current).add(business.id))}><EyeOff size={16}/>Siyahıda müvəqqəti gizlət</button>
                  <BusinessRemovalRequest business={business}/>
                </div>
              </details>
            </div>
          </article>;
        })}
      </div>
    </>}
    {panel?.kind === "clicks" && <OwnerClicksDialog business={panel.business} onClose={() => setPanel(undefined)}/>}
    {panel?.kind === "reviews" && <OwnerReviewsDialog business={panel.business} onClose={() => setPanel(undefined)}/>}
    {paying && <BusinessPackageDialog business={{ id: paying.id, title: paying.title, package: paying.package }} onClose={() => setPaying(null)} onPaid={() => setAttempt(value => value + 1)}/>}
    {choosing && <ChosenBusinessDialog business={{ id: choosing.id, title: choosing.title, chosen: choosing.chosen }} onClose={() => setChoosing(null)} onPaid={() => setAttempt(value => value + 1)}/>}
  </div>;
}
