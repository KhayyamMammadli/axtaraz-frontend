"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useOwnershipFormOptions } from "./use-ownership-form-options";
import { businessMenuLabels } from "./create-fields";
import styles from "./business-edit.module.css";

type Business = {
  id: number; title: string; status: string; slogan: string | null; description: string | null; mobile_number: string | null;
  subdomain: string | null; template: string | null; category: string | null; active_menu_links: string[]; work_days: (number | string)[];
  socials: { instagram?: string | null; facebook?: string | null; x?: string | null; telegram?: string | null; youtube?: string | null };
  package: { id: number | null; title: string | null; status: string | null; ends_at: string | null } | null;
  listings: { limit: number | null; added: number; remaining: number | null } | null;
};

/** "994501234567" / "+994 50 123 45 67" => the 9 digits after the country code */
const localPhone = (value: string | null) => {
  const digits = (value ?? "").replace(/\D/g, "");
  return (digits.startsWith("994") ? digits.slice(3) : digits.replace(/^0/, "")).slice(0, 9);
};

/** Dashboard of the package: end date, listings added and listings left (the API counts them, nothing is added up here) */
function Dashboard({ business }: { business: Business }) {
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
      {listings?.limit != null && <small>{listings.limit} − {listings.added}</small>}
    </div>
    {active
      ? <div className={styles.dashboardNote}>Paketi dəyişəndə əvvəl əlavə edilmiş elanlar qalır və öz vaxtı bitəndə saytdan çıxır. Əvvəlki paketdən qalan elan sayı yeni paketin üzərinə əlavə olunmur: yeni paketin limitindən mövcud elanlar çıxılır. Paketi <Link href="/account/businesses">“Bizneslərim” bölməsindən</Link> dəyişə bilərsiniz.</div>
      : <div className={styles.dashboardNote}>Paket aktiv deyil, ona görə elan limiti göstərilmir. Paketi <Link href="/account/businesses">“Bizneslərim” bölməsindən</Link> ödəyə və ya dəyişə bilərsiniz.</div>}
  </div>;
}

export function BusinessEdit({ id }: { id: string }) {
  const router = useRouter();
  const options = useOwnershipFormOptions();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState({ title: "", slogan: "", description: "", phone: "", instagram: "", facebook: "", x: "", telegram: "", youtube: "" });
  const [days, setDays] = useState<number[]>([]);
  const [menu, setMenu] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/my/ownerships/${id}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw new Error(payload.message || "Biznes yüklənmədi.");
      const item: Business = payload.data;
      if (controller.signal.aborted) return;
      setBusiness(item);
      setData({
        title: item.title ?? "", slogan: item.slogan ?? "", description: item.description ?? "", phone: localPhone(item.mobile_number),
        instagram: item.socials?.instagram ?? "", facebook: item.socials?.facebook ?? "", x: item.socials?.x ?? "",
        telegram: item.socials?.telegram ?? "", youtube: item.socials?.youtube ?? "",
      });
      setDays(item.work_days.map(Number).filter(day => day >= 1 && day <= 7));
      setMenu(item.active_menu_links ?? []);
    }).catch(reason => { if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason.message : "Biznes yüklənmədi."); });
    return () => controller.abort();
  }, [id]);

  const field = (key: keyof typeof data) => ({ value: data[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setData(current => ({ ...current, [key]: event.target.value })) });
  const toggle = <T,>(list: T[], value: T) => list.includes(value) ? list.filter(item => item !== value) : [...list, value];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !business) return;
    const phone = data.phone.replace(/\D/g, "").replace(/^0/, "");
    if (!data.title.trim() || !data.slogan.trim() || !data.description.trim()) { setError("Biznes adı, sloqan və haqqımızda məlumatı daxil edin."); return; }
    if (!/^\d{9}$/.test(phone)) { setError("Əsas telefon nömrəsini yoxlayın."); return; }
    if (!days.length) { setError("Ən azı bir iş günü seçin."); return; }
    lock.current = true; setSaving(true); setError("");
    try {
      const response = await fetch(`/api/my/ownerships/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.title, slogan: data.slogan, description: data.description, mobile_number: `994${phone}`,
          work_days: [...days].sort(), active_menu_links: menu,
          social_instagram: data.instagram, social_facebook: data.facebook, social_x: data.x, social_telegram: data.telegram, social_youtube: data.youtube,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.success !== true) throw new Error(payload.message || "Biznes yenilənmədi.");
      router.replace("/account/businesses"); router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Biznes yenilənmədi.");
      lock.current = false; setSaving(false);
    }
  }

  const frozen = business !== null && business.status !== "active";
  return <div className={styles.page} data-business-edit><div className="page-shell">
    <div className={styles.heading}>
      <Link href="/account/businesses" aria-label="Bizneslərə qayıt"><ArrowLeft size={20}/></Link>
      <h1>Biznesi redaktə et{business && <small>{business.title}</small>}</h1>
    </div>
    {loadError ? <p role="alert">{loadError}</p> : !business ? <LoadingSpinner label="Biznes yüklənir" size="page"/> : <>
      <Dashboard business={business}/>
      <form className={`${styles.panel} ${styles.form}`} onSubmit={submit}>
        <h2>Biznes məlumatları</h2>
        <div className={styles.locked}>
          <div><span>Subdomen</span><strong>{business.subdomain ?? "—"}</strong></div>
          <div><span>Kateqoriya</span><strong>{business.category ?? "—"}</strong></div>
          <div><span>Şablon</span><strong>{business.template ?? "—"}</strong></div>
        </div>
        <p className={styles.hint}>Subdomen, kateqoriya, şablon və şəkillər redaktə zamanı dəyişmir. Yalnız mətn və əlaqə məlumatları yenilənir.</p>
        {frozen && <p className={styles.error} role="alert">Biznes məlumatları yalnız statusu aktiv olduğu halda dəyişdirilə bilər.</p>}
        <div className={styles.grid}>
          <label>Biznes adı <em>*</em><input required maxLength={100} disabled={saving} {...field("title")}/></label>
          <label>Sloqan <em>*</em><span className={styles.count}>{data.slogan.length}/80</span><input required maxLength={80} disabled={saving} {...field("slogan")}/></label>
          <label className={styles.full}>Haqqımızda <em>*</em><span className={styles.count}>{data.description.length}/1000</span><textarea required maxLength={1000} disabled={saving} {...field("description")}/></label>
          <label>Əsas telefon <em>*</em><div className={styles.phone}><span>+994</span><input required type="tel" inputMode="numeric" maxLength={10} placeholder="501234567" disabled={saving} {...field("phone")}/></div></label>
          <label>Instagram<input placeholder="@biznesiniz" disabled={saving} {...field("instagram")}/></label>
          <label>Facebook<input disabled={saving} {...field("facebook")}/></label>
          <label>X<input disabled={saving} {...field("x")}/></label>
          <label>Telegram<input disabled={saving} {...field("telegram")}/></label>
          <label>Youtube<input disabled={saving} {...field("youtube")}/></label>
          <fieldset className={styles.full} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 700, fontSize: 14, padding: 0 }}>İş günləri <em style={{ color: "#ed344b", fontStyle: "normal" }}>*</em></legend>
            <div className={styles.options}>{options.data?.week_days.map(day => <label key={day.id}><input type="checkbox" checked={days.includes(day.id)} disabled={saving} onChange={() => setDays(current => toggle(current, day.id))}/>{day.name}</label>)}</div>
          </fieldset>
          <fieldset className={styles.full} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 700, fontSize: 14, padding: 0 }}>Menyu bölmələri</legend>
            <div className={styles.options}>{options.data?.menu_links.map(link => <label key={link}><input type="checkbox" checked={menu.includes(link)} disabled={saving} onChange={() => setMenu(current => toggle(current, link))}/>{businessMenuLabels[link as keyof typeof businessMenuLabels] ?? link}</label>)}</div>
          </fieldset>
        </div>
        <div className={styles.review}>Yadda saxladıqdan sonra dəyişikliklər yoxlamaya göndərilir və təsdiq olunana qədər biznes “Dəyişiklik yoxlanılır” statusunda olur. Köhnə və yeni məlumat idarəetmə panelində müqayisə olunur.</div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Link href="/account/businesses">İmtina et</Link>
          <button type="submit" disabled={saving || frozen || !options.data}>{saving ? "Saxlanılır…" : "Yadda saxla"}</button>
        </div>
      </form>
    </>}
  </div></div>;
}
