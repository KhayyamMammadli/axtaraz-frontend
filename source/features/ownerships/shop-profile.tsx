import { useState } from "react";
import type { Listing } from "../listings/data";
import { MapPin } from "lucide-react";
import { translated, type Content, type Language } from "./shop-trial";
import s from "./owner-workspace.module.css";
import c from "./shop.module.css";

const copy = {
  az: { name: "Azərbaycan", about: "Haqqımızda", address: "Ünvan", listings: "Elanlar", contact: "Əlaqə" },
  ru: { name: "Русский", about: "О нас", address: "Адрес", listings: "Объявления", contact: "Контакты" },
  en: { name: "English", about: "About us", address: "Address", listings: "Listings", contact: "Contact" },
};
const fields: Record<keyof Content, string> = { title: "Biznesin adı", slogan: "Qısa təqdimat", description: "Haqqımızda", address: "Ünvan" };
export type Languages = Partial<Record<Language, Partial<Content> & { offers?: Record<string, string> }>>;

export function ProfileLanguages({ source, catalog, drafts, change }: { source: Content; catalog: Listing[]; drafts: Languages; change: (drafts: Languages) => void }) {
  const [lang, choose] = useState<Language>("az");
  const [edit, editing] = useState(false);
  const original = translated(source, drafts.az ?? {});
  const strings = copy[lang];
  const current = drafts[lang] ?? {};
  const display = translated(original, current);
  const fallback = (item: Listing) => drafts.az?.offers?.[item.id]?.trim() || item.title;
  return <>
    <div className={c.switcher}>{(Object.keys(copy) as Language[]).map(id =>
      <button type="button" key={id} aria-pressed={lang === id} onClick={() => choose(id)}>{copy[id].name}</button>)}</div>
    {edit ? <>
      <small>{lang === "az" ? "Boş saxladığınız sahədə əvvəlki mətn qalır." : "Tərcümə yazılmayan yerdə Azərbaycan dilindəki mətn görünür."}</small>
      {(Object.keys(fields) as (keyof Content)[]).map(field => <label key={field}>{fields[field]}
        <textarea value={current[field] ?? ""} rows={field === "description" ? 5 : 2} maxLength={field === "description" ? 4000 : 180}
          placeholder={(lang === "az" ? source : original)[field].slice(0, 120)}
          onChange={e => change({ ...drafts, [lang]: { ...current, [field]: e.target.value } })}/>
      </label>)}
      {!!catalog.length && <details className={s.card}>
        <summary>Elan başlıqları · {catalog.length}</summary>
        {catalog.map(item => <label key={item.id}>{item.title}
          <input maxLength={180} value={current.offers?.[item.id] ?? ""} placeholder={fallback(item)}
            onChange={e => change({ ...drafts, [lang]: { ...current, offers: { ...current.offers, [item.id]: e.target.value } } })}/>
        </label>)}
      </details>}
      <button type="button" className={s.primary} onClick={() => editing(false)}>Önbaxışa keç</button>
    </> : <>
      <button type="button" className={s.primary} onClick={() => editing(true)}>Mətni dəyiş</button>
      <section className={c.profile} lang={lang}>
        <strong>{display.title}</strong>
        {display.slogan && <p>{display.slogan}</p>}
        {display.description && <><h3>{strings.about}</h3><p>{display.description}</p></>}
        {!!catalog.length && <details>
          <summary>{strings.listings} · {catalog.length}</summary>
          {catalog.map(item => <p key={item.id}>{current.offers?.[item.id]?.trim() || fallback(item)} · {item.price}</p>)}
        </details>}
        {display.address && <><h3><MapPin size={15}/>{strings.contact}</h3><b>{strings.address}</b><p>{display.address}</p></>}
      </section>
      <small>Dil seçimi bu önbaxışa aiddir. Mətnləri özünüz daxil edin.</small>
    </>}
  </>;
}
