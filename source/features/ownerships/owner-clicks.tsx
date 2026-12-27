"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { addAdLink, loadOwnerClicks, removeAdLink, renameAdLink, type AdLink, type OwnerClicks } from "./page-api";
import styles from "./owner-panels.module.css";

const channels: Record<string, string> = {
  phone: "Telefon", whatsapp: "WhatsApp", telegram: "Telegram", message: "Mesaj", email: "E-poçt", website: "Veb-sayt",
  instagram: "Instagram", facebook: "Facebook", x: "X", youtube: "YouTube", tiktok: "TikTok", linkedin: "LinkedIn",
  follow: "İzlə", share: "Paylaş", card: "Vizit kartı",
};
const periods = [[7, "7 gün"], [30, "30 gün"], [90, "90 gün"], [365, "1 il"]] as const;
const fmt = (value: number) => value.toLocaleString("az-AZ");
const day = (value: string) => value.split("-").reverse().slice(0, 2).join(".");

function Timeline({ rows }: { rows: NonNullable<OwnerClicks["timeline"]> }) {
  // A long period is shown by weeks
  const step = rows.length > 90 ? 7 : 1;
  const bars = Array.from({ length: Math.ceil(rows.length / step) }, (_, index) => rows.slice(index * step, (index + 1) * step))
    .map(group => ({ date: group[0].date, views: group.reduce((sum, row) => sum + row.views, 0), clicks: group.reduce((sum, row) => sum + row.clicks, 0) }));
  const max = Math.max(1, ...bars.flatMap(row => [row.views, row.clicks]));
  return <section aria-label="Günlər üzrə">
    <h3>{step > 1 ? "Həftələr üzrə" : "Günlər üzrə"}</h3>
    <div className={styles.days}>{bars.map(row => <span key={row.date} title={`${day(row.date)} · ${row.views} baxış · ${row.clicks} klik`}>
      <i style={{ height: row.views / max * 100 + "%" }}/>{row.clicks > 0 && <i style={{ height: row.clicks / max * 100 + "%" }}/>}</span>)}</div>
    <p className={styles.legend}><span>{day(bars[0].date)}</span><span>Mavi: baxış · Qırmızı: əlaqə klikləri</span><span>{day(rows[rows.length - 1].date)}</span></p>
  </section>;
}

function Links({ business, links, reload }: { business: number; links: AdLink[]; reload: () => void }) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string }>();
  const [copied, setCopied] = useState<number>();
  const [removing, setRemoving] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      setName("");
      setEditing(undefined);
      setRemoving(undefined);
      reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Əməliyyat alınmadı."); }
    finally { setBusy(false); }
  }
  const valid = (value: string) => value.trim().length >= 2;
  return <section aria-label="Reklam linkləri">
    <h3>Reklam linkləri</h3>
    <p className={styles.note}>Hər reklam üçün ayrı link yaradın və onu reklamda paylaşın. Müştərinin hansı linkdən gəldiyi və əlaqə saxlayıb-saxlamadığı burada görünür.</p>
    <form className={styles.add} style={{ margin: "12px 0" }} onSubmit={event => { event.preventDefault(); if (valid(name)) void run(() => addAdLink(business, name.trim())); }}>
      <input aria-label="Yeni linkin adı" placeholder="Məsələn, Instagram reklamı" maxLength={80} value={name} onChange={event => setName(event.target.value)}/>
      <button type="submit" className={styles.primary} disabled={busy || !valid(name)}><Plus size={16} aria-hidden="true"/>Link yarat</button>
    </form>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.panel}>{links.map(link => <article key={link.id} className={styles.item}>
      {editing?.id === link.id ? <form className={styles.add} onSubmit={event => { event.preventDefault(); if (valid(editing.name)) void run(() => renameAdLink(business, link.id, editing.name.trim())); }}>
        <input autoFocus aria-label="Linkin adı" maxLength={80} value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })}/>
        <button type="submit" className={styles.primary} disabled={busy || !valid(editing.name)}>Saxla</button>
        <button type="button" disabled={busy} onClick={() => setEditing(undefined)}>Ləğv et</button>
      </form> : <strong>{link.name}</strong>}
      <span>{link.url}</span>
      <span className={styles.note}>{fmt(link.visits)} ziyarət · {fmt(link.contacts)} əlaqə (telefon {fmt(link.phone)}, WhatsApp {fmt(link.whatsapp)}, mesaj {fmt(link.message)})</span>
      <div className={styles.controls}>
        <button type="button" onClick={() => void navigator.clipboard.writeText(link.url).then(() => setCopied(link.id), () => setError("Link kopyalanmadı."))}>
          {copied === link.id ? <Check size={16} aria-hidden="true"/> : <Copy size={16} aria-hidden="true"/>}{copied === link.id ? "Kopyalandı" : "Kopyala"}</button>
        <button type="button" disabled={busy} onClick={() => setEditing({ id: link.id, name: link.name })}><Pencil size={15} aria-hidden="true"/>Adını dəyiş</button>
        <button type="button" disabled={busy} onClick={() => removing === link.id ? void run(() => removeAdLink(business, link.id)) : setRemoving(link.id)}>
          <Trash2 size={15} aria-hidden="true"/>{removing === link.id ? "Silinsin?" : "Sil"}</button>
      </div>
    </article>)}</div>
  </section>;
}

/** Visits, contact clicks and ad links of an own business. What the package does not give is named, not shown as zero. */
export function OwnerClicksPanel({ business, days, onDays }: { business: { id: number }; days: number; onDays?: (days: number) => void }) {
  const [data, setData] = useState<OwnerClicks>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    loadOwnerClicks(business.id, days, controller.signal).then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Statistika yüklənmədi."); });
    return () => controller.abort();
  }, [business.id, days, attempt]);
  const pressed = Object.entries(data?.channels ?? {}).filter(([, clicks]) => clicks > 0).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...pressed.map(([, clicks]) => clicks));
  const missing = data && [!data.channels && "əlaqə klikləri (Plus)", !data.contact_rate && "əlaqə faizi (Pro)", !data.links && "reklam linkləri (Biznes)"].filter(Boolean);
  return <div className={styles.panel}>
    {onDays && <div className={styles.periods} role="group" aria-label="Dövr">{periods.map(([value, label]) =>
      <button key={value} type="button" aria-pressed={days === value} onClick={() => onDays(value)}>{label}</button>)}</div>}
    {error && <p role="alert" className={styles.error}>{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən yoxla</button></p>}
    {!data ? !error && <p role="status">Statistika yüklənir…</p> : <>
      <div className={styles.totals}>
        <div><span>Səhifəyə baxış</span><strong>{fmt(data.views)}</strong></div>
        <div><span>Ziyarətçi</span><strong>{fmt(data.visits)}</strong></div>
        {data.contact_rate && <div><span>Əlaqə saxlayan</span><strong>{data.contact_rate.percent == null ? "—" : data.contact_rate.percent.toLocaleString("az-AZ") + "%"}</strong></div>}
      </div>
      {data.channels && <section aria-label="Düymələr üzrə kliklər"><h3>Düymələr üzrə kliklər</h3>
        {pressed.length ? <ul className={styles.bars}>{pressed.map(([key, clicks]) => <li key={key}><span>{channels[key] ?? key}</span>
          <i><b style={{ width: clicks / max * 100 + "%" }}/></i><strong>{fmt(clicks)}</strong></li>)}</ul> : <p className={styles.note}>Bu dövrdə klik olmayıb.</p>}
      </section>}
      {data.timeline && data.timeline.length > 0 && <Timeline rows={data.timeline}/>}
      {data.links && <Links business={business.id} links={data.links} reload={() => setAttempt(value => value + 1)}/>}
      {missing && missing.length > 0 && <p className={styles.note}>Paketinizdə yoxdur: {missing.join(", ")}.</p>}
    </>}
  </div>;
}

export function OwnerClicksDialog({ business, onClose }: { business: { id: number; title: string }; onClose: () => void }) {
  const [days, setDays] = useState(30);
  return <BusinessDialog title="Statistika" subtitle={business.title} onClose={onClose}>
    <OwnerClicksPanel business={business} days={days} onDays={setDays}/>
  </BusinessDialog>;
}
