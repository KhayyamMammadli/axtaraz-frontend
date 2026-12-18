"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Package, Pencil, Plus, Star, Store, Trash2, X } from "lucide-react";
import { BusinessPackageDialog, ChosenBusinessDialog } from "@/features/payments/service-dialogs";
import { BusinessCard } from "@/features/home/premium-businesses-carousel";
import type { Ownership as PublicOwnership } from "@/features/ownerships/api";

type Ownership = PublicOwnership & {
  package?: { id: number | null; title: string | null; status: string | null; ends_at: string | null } | null;
  chosen?: { active: boolean; ends_at: string | null } | null;
};

/** Own level of a business (apart from the package): chosen = on the home page. Only an approved business may buy it. */
function ChosenState({ business, onPay }: { business: Ownership; onPay: () => void }) {
  const active = business.chosen?.active === true;
  return <div className={styles.packageState}>
    <span className={`${styles.businessStatus} ${active ? styles.statusActive : styles.statusPending}`}><Star size={14}/>{active ? `Seçilmiş${business.chosen?.ends_at ? `, ${business.chosen.ends_at} tarixinədək` : ""}` : "Seçilmiş deyil"}</span>
    {business.status === "active" && <button type="button" onClick={onPay}>{active ? "Müddəti uzat" : "Seçilmiş et"}</button>}
  </div>;
}

/** Package line of a business. The status is the indexed package_status of the server (a cron ends it), not a date check here. */
function PackageState({ business, onPay }: { business: Ownership; onPay: () => void }) {
  const state = business.package;
  const active = state?.status === "active";
  return <div className={styles.packageState}>
    <span className={`${styles.businessStatus} ${active ? styles.statusActive : styles.statusPending}`}><Package size={14}/>{state?.id ? `${state.title ?? "Paket"}: ${active ? `aktiv${state.ends_at ? `, ${state.ends_at} tarixinədək` : ""}` : "ödənilməyib / bitib"}` : "Paket seçilməyib"}</span>
    <button type="button" onClick={onPay}>{active ? "Paketi dəyiş" : "Paketi ödə"}</button>
  </div>;
}
import styles from "./account-cabinet.module.css";

export function AccountBusinesses({ listView }: { listView: boolean }) {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Ownership[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/my/ownerships?view=businesses", { signal: controller.signal, cache: "no-store" }).then(async response => {
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.data)) throw new Error(payload.message || "Bizneslər yüklənmədi.");
      if (!controller.signal.aborted) setBusinesses(payload.data);
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(error.message || "Bizneslər yüklənmədi.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);
  const [action, setAction] = useState<{ type: "edit" | "delete"; business: Ownership } | null>(null);
  const [paying, setPaying] = useState<Ownership | null>(null);
  const [choosing, setChoosing] = useState<Ownership | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (action) dialog.current?.showModal(); }, [action]);
  return <div className={styles.businessPanel}>
    <div className={styles.businessHeading}><h2>Biznes siyahısı</h2><Link href="/ownerships/create"><Plus size={17}/> Yeni biznes</Link></div>
    {loading ? <LoadingSpinner label="Bizneslər yüklənir" size="page"/> : loadError ? <p role="alert">{loadError} <button type="button" onClick={() => {
      setLoadError(""); setLoading(true); setAttempt(value => value + 1);
    }}>Yenidən cəhd et</button></p> : !businesses.length ? <div className={styles.empty}><Store size={35}/><h2>Hələ biznes yoxdur</h2><p>İlk biznesinizi əlavə edərək başlayın.</p></div> : listView ? <div className={styles.tableWrap}><table className={styles.listingTable}><caption className="sr-only">Bizneslərim</caption><thead><tr><th scope="col">Biznes</th><th scope="col">Əlaqə nömrəsi</th><th scope="col">Sloqan</th><th scope="col">Status</th><th scope="col">Paket</th><th scope="col">İş günləri</th><th scope="col">Əməliyyat</th></tr></thead><tbody>{businesses.map(business => <tr key={business.id}><td><div className={styles.businessTableIdentity}><img src={business.main_image_full || ""} alt=""/><strong>{business.title}</strong></div></td><td><a href={`tel:${business.mobile_number?.replace(/\s/g, "")}`}>{business.mobile_number}</a></td><td>{business.slogan}</td><td><span className={`${styles.businessStatus} ${business.status === "active" ? styles.statusActive : styles.statusPending}`}>{business.status === "active" ? <Check size={14}/> : <Clock size={14}/>} {business.status === "active" ? "Aktivdir" : "Gözləmədə"}</span></td><td><PackageState business={business} onPay={() => setPaying(business)}/><ChosenState business={business} onPay={() => setChoosing(business)}/></td><td className={styles.workHours}>{business.work_day_names?.join(", ") || "Qeyd edilməyib"}</td><td><div className={styles.tableActions}><button onClick={() => router.push(`/ownerships/${business.id}/edit`)} aria-label={`${business.title} — redaktə et`}><Pencil size={15}/></button><button onClick={() => setAction({ type: "delete", business })} aria-label={`${business.title} — sil`}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className={styles.businessCards}>{businesses.map(business => <div key={business.id} className={styles.businessCardWrap}><BusinessCard business={business} onEdit={() => router.push(`/ownerships/${business.id}/edit`)} onDelete={() => setAction({ type: "delete", business })}/><PackageState business={business} onPay={() => setPaying(business)}/><ChosenState business={business} onPay={() => setChoosing(business)}/></div>)}</div>}
    {paying && <BusinessPackageDialog business={{ id: paying.id, title: paying.title, package: paying.package }} onClose={() => setPaying(null)} onPaid={() => setAttempt(value => value + 1)}/>}
    {choosing && <ChosenBusinessDialog business={{ id: choosing.id, title: choosing.title, chosen: choosing.chosen }} onClose={() => setChoosing(null)} onPaid={() => setAttempt(value => value + 1)}/>}
    {action && <dialog ref={dialog} className={styles.profileDialog} onCancel={() => setAction(null)} aria-labelledby="business-action-title"><div className={styles.modalHeading}><h2 id="business-action-title">{action.type === "edit" ? "Biznesi redaktə et" : "Biznesi sil"}</h2><button type="button" onClick={() => setAction(null)} aria-label="Bağla"><X size={20}/></button></div>{action.type === "delete" ? <><p>“{action.business.title}” demo siyahınızdan silinsin?</p><div className={styles.modalFooter}><button onClick={() => setAction(null)}>İmtina et</button><button type="submit" onClick={() => { setBusinesses(previous => previous.filter(item => item.id !== action.business.id)); setAction(null); }}>Sil</button></div></> : <form onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); setBusinesses(previous => previous.map(item => item.id === action.business.id ? { ...item, title: String(data.get("title")), mobile_number: String(data.get("phone")), slogan: String(data.get("slogan")) } : item)); setAction(null); }}><label>Biznes adı<input name="title" defaultValue={action.business.title} required/></label><label>Əlaqə nömrəsi<input name="phone" type="tel" defaultValue={action.business.mobile_number || ""} required/></label><label>Sloqan<input name="slogan" defaultValue={action.business.slogan || ""}/></label><div className={styles.modalFooter}><button type="button" onClick={() => setAction(null)}>İmtina et</button><button type="submit">Yadda saxla</button></div></form>}</dialog>}
  </div>;
}
