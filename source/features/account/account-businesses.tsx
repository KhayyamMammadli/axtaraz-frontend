"use client";

import { useSession } from "@/features/auth/session";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChartColumn, Check, Clock, MessageSquareText, EyeOff, Pencil, Plus, Star, Store } from "lucide-react";
import { BusinessPackageDialog, ChosenBusinessDialog } from "@/features/payments/service-dialogs";
import { BusinessRemovalRequest } from "@/features/ownerships/business-removal-request";
import { LetterPreviewButton } from "@/features/ownerships/letter-preview-button";
import { ProfileCardButton } from "@/features/ownerships/profile-card-button";
import { OwnerClicksDialog } from "@/features/ownerships/owner-clicks";
import { OwnerReviewsDialog } from "@/features/ownerships/owner-reviews";
import { BusinessCard } from "@/features/home/premium-businesses-carousel";
import type { Ownership } from "@/features/ownerships/api";
import { BusinessPackageIcon } from "@/features/ownerships/business-package-icon";
import { findBusinessPackageLook } from "@/features/ownerships/business-plans";

import { visibleBusinesses } from "./author-content";
import dashboard from "./account-businesses.module.css";
import management from "./author-content.module.css";
import styles from "./account-cabinet.module.css";

/** Package line of a business. The status is the indexed package_status of the server (a cron ends it), not a date check here. */
function PackageState({ business, onPay }: { business: Ownership; onPay: () => void }) {
  const state = business.package;
  const active = state?.status === "active";
  const look = findBusinessPackageLook(state?.title);
  return <div className={styles.packageState}>
    <span className={`${styles.businessStatus} ${active ? styles.statusActive : styles.statusPending}`}><BusinessPackageIcon tier={look?.tier} size={14}/>{state?.id ? `${state.title ?? "Paket"}: ${active ? `aktiv${state.ends_at ? `, ${state.ends_at} tarixinədək` : ""}` : "ödənilməyib / bitib"}` : "Paket seçilməyib"}</span>
    {active && <small>Cari qalıq və yeni limit üçün paket seçiminə baxın.</small>}
    <button type="button" onClick={onPay}>{active ? "Paketi dəyiş" : state?.id ? "Ödənişə davam et" : "Paket seç"}</button>
  </div>;
}

/** Own level of a business (apart from the package): chosen = on the home page. Only an approved business may buy it. */
function ChosenState({ business, onPay }: { business: Ownership; onPay: () => void }) {
  if (business.id <= 0) return null;
  const active = business.chosen?.active === true;
  return <div className={styles.packageState}>
    <span className={`${styles.businessStatus} ${active ? styles.statusActive : styles.statusPending}`}><Star size={14}/>{active ? `Seçilmiş${business.chosen?.ends_at ? `, ${business.chosen.ends_at} tarixinədək` : ""}` : "Seçilmiş deyil"}</span>
    {business.status === "active" && <button type="button" onClick={onPay}>{active ? "Müddəti uzat" : "Seçilmiş et"}</button>}
  </div>;
}

export function AccountBusinesses({ listView }: { listView: boolean }) {
  const { customer, loading, error } = useSession();
  if (loading) return <LoadingSpinner label="Hesab yoxlanılır"/>;
  if (!customer || error) return <p role="alert">{error || "Bizneslərə baxmaq üçün daxil olun."}</p>;
  return <BusinessDashboard key={customer.id} listView={listView}/>;
}

function BusinessDashboard({ listView }: { listView: boolean }) {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Ownership[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    fetch("/api/my/ownerships?view=businesses", { signal: controller.signal, cache: "no-store" }).then(async response => {
      const payload = await response.json();
      if (!response.ok || payload?.success !== true || !Array.isArray(payload.data)) throw new Error(payload.message || "Bizneslər yüklənmədi.");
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
  function editBusiness(business: Ownership) {
    router.push(`/ownerships/${business.id}/edit`);
  }
  function businessActions(business: Ownership) {
    return <>
      <button type="button" className={management.hide} onClick={() => setPanel({ kind: "clicks", business })}><ChartColumn size={16} aria-hidden="true"/> Statistika</button>
      <button type="button" className={management.hide} onClick={() => setPanel({ kind: "reviews", business })}><MessageSquareText size={16} aria-hidden="true"/> Rəylər</button>
      <ProfileCardButton business={business} editor/>
      {business.status === "active" && business.id > 0 && <LetterPreviewButton businessTitle={business.title}/>}
      <button type="button" className={management.hide} aria-label={business.title + " — siyahıda müvəqqəti gizlət"}
      onClick={() => setHidden(current => new Set(current).add(business.id))}>
      <EyeOff size={16} aria-hidden="true"/> Gizlət
    </button><BusinessRemovalRequest business={business}/></>;
  }
  return <div className={`${styles.businessPanel} ${dashboard.account}`}>
    <div className={styles.businessHeading}>
      <h2>Bizneslərim</h2><Link prefetch={false} href="/ownerships/create"><Plus size={17}/> Yeni biznes</Link>
    </div>
    {loading ? <LoadingSpinner label="Bizneslər yüklənir" size="page"/> : loadError ? <p role="alert">{loadError} <button type="button" onClick={() => {
      setLoadError(""); setLoading(true); setAttempt(value => value + 1);
    }}>Yenidən cəhd et</button></p> : !businesses.length ? <div className={styles.empty}>
      <Store size={35}/><h2>Dərc edilmiş biznes yoxdur</h2><p>İlk biznesinizi əlavə edərək başlayın.</p>
    </div> : <>
      <p className={management.note}>Gizlətmə yalnız bu siyahıya aiddir və səhifəni yeniləyənədək qüvvədədir.
        {" "}Biznesi silmək üçün <Link prefetch={false} href="/messages?view=support&ticket=new">dəstəyə yazın</Link>.</p>
      {visible.length < businesses.length && <p className={management.note} role="status">
        {businesses.length-visible.length} biznes gizlədilib. <button type="button" onClick={()=>setHidden(new Set())}>Hamısını yenidən göstər</button>
      </p>}
      {visible.length > 0 && (listView ? <div className={styles.tableWrap}>
        <table className={styles.listingTable}>
          <caption className="sr-only">Bizneslərim</caption>
          <thead><tr>{["Biznes","Əlaqə nömrəsi","Sloqan","Status","Paket","İş günləri","Əməliyyat"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{visible.map(business => <tr key={business.id}>
            <td><div className={styles.businessTableIdentity}>
              {(business.main_image || business.main_image_full) && <img src={business.main_image || business.main_image_full || undefined} alt="" loading="lazy"/>}<strong>{business.title}</strong>
            </div></td>
            <td>{business.mobile_number ? <a href={`tel:${business.mobile_number.replace(/\s/g,"")}`}>{business.mobile_number}</a> : "—"}</td>
            <td>{business.slogan}</td>
            <td><span className={`${styles.businessStatus} ${business.status === "active" ? styles.statusActive : styles.statusPending}`}>
              {business.status === "active" ? <Check size={14}/> : <Clock size={14}/>} {business.status === "active" ? "Aktivdir" : "Gözləmədə"}
            </span></td>
            <td><PackageState business={business} onPay={() => setPaying(business)}/><ChosenState business={business} onPay={() => setChoosing(business)}/></td>
            <td className={styles.workHours}>{business.work_day_names?.join(", ") || "Qeyd edilməyib"}</td>
            <td><div className={styles.tableActions}><button type="button" onClick={() => editBusiness(business)}
              aria-label={`${business.title} — redaktə et`}><Pencil size={15}/></button></div>{businessActions(business)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <div className={styles.businessCards}>
        {visible.map(business => <div key={business.id} className={`${styles.businessCardWrap} ${dashboard.published}`}>
          <BusinessCard business={business} onEdit={() => editBusiness(business)}/>
          <PackageState business={business} onPay={() => setPaying(business)}/>
          <ChosenState business={business} onPay={() => setChoosing(business)}/>
          {businessActions(business)}
        </div>)}
      </div>)}
    </>}
    {panel?.kind === "clicks" && <OwnerClicksDialog business={panel.business} onClose={() => setPanel(undefined)}/>}
    {panel?.kind === "reviews" && <OwnerReviewsDialog business={panel.business} onClose={() => setPanel(undefined)}/>}
    {paying && <BusinessPackageDialog business={{ id: paying.id, title: paying.title, package: paying.package }} onClose={() => setPaying(null)} onPaid={() => setAttempt(value => value + 1)}/>}
    {choosing && <ChosenBusinessDialog business={{ id: choosing.id, title: choosing.title, chosen: choosing.chosen }} onClose={() => setChoosing(null)} onPaid={() => setAttempt(value => value + 1)}/>}
  </div>;
}
