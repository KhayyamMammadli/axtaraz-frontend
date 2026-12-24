import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import type { Listing } from "@/features/listings/data";
import { maxFeatured as limit } from "./storefront";
import styles from "./profile-menu-editor.module.css";

type Contact = { id: number; title: string; ownerId: number; slug: string };
type Choice = { id: string; title: string; href: string };
export function showcaseChoices(businessId: number, contacts: Contact[], demo: boolean): Choice[] {
  if (!Number.isSafeInteger(businessId) || businessId <= 0 || demo) return [];
  const seen = new Set<number>();
  return contacts.flatMap(item => {
    if (item.ownerId !== businessId || !Number.isSafeInteger(item.id) || item.id <= 0 || seen.has(item.id) ||
        typeof item.title !== "string" || !item.title.trim() || typeof item.slug !== "string" || !item.slug || item.slug === "." || item.slug === ".." || /[\s/\\?#]/.test(item.slug)) return [];
    seen.add(item.id);
    return [{ id: String(item.id), title: item.title.trim(), href: "/ad/" + encodeURIComponent(item.slug) }];
  });
}

export function showcaseKey(businessId: number, userId?: number) {
  if (!Number.isSafeInteger(businessId) || businessId < 1) return;
  if (!userId || !Number.isSafeInteger(userId) || userId <= 0) return;
  return "axtar:showcase:v1:" + userId + ":" + businessId;
}

// Hydrate titles and URLs only from the current active inventory. The tab stores IDs alone.
export function showcaseOrder(entries: Choice[], ids: unknown) {
  const byId = new Map(entries.map(item => [item.id, item]));
  const chosen = new Set<string>();
  if (Array.isArray(ids)) {
    for (const value of ids) {
      const id = typeof value === "string" || Number.isSafeInteger(value) ? String(value) : "";
      if (byId.has(id)) chosen.add(id);
      if (chosen.size === limit) break;
    }
  }
  return Array.from(chosen, id => byId.get(id)!);
}

export function moveShowcase(ids: string[], index: number, direction: -1 | 1) {
  const next = index + direction;
  if (index < 0 || index >= ids.length || next < 0 || next >= ids.length) return ids;
  const order = [...ids];
  [order[index], order[next]] = [order[next], order[index]];
  return order;
}

export function showcaseSearch(entries: Pick<Choice, "id" | "title">[], query: string) {
  const terms = normalizeCatalogText(query).split(/\s+/).filter(Boolean);
  return entries.filter(item => {
    const text = normalizeCatalogText(item.title + " " + item.id);
    return terms.every(term => text.includes(term));
  });
}

export function ShowcasePicker({ catalog, selected, onChange }: {
  catalog: Listing[]; selected: Listing[]; onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(8);
  const ids = selected.map(item => item.id);
  const matches = showcaseSearch(catalog.filter(item => !ids.includes(item.id)), query);
  return <details className={styles.picker}>
    <summary>Elanları seç ({selected.length}/{limit})</summary>
    {selected.map(({ id, title }, index) => <div key={id}>
      <span>{title}</span>
      <button type="button" aria-label={title + " yuxarı"} disabled={!index}
        onClick={() => onChange(moveShowcase(ids, index, -1))}><ChevronUp size={16}/></button>
      <button type="button" aria-label={title + " aşağı"} disabled={index === ids.length - 1}
        onClick={() => onChange(moveShowcase(ids, index, 1))}><ChevronDown size={16}/></button>
      <button type="button" aria-label={title + " vitrindən çıxar"}
        onClick={() => onChange(ids.filter(value => value !== id))}><X size={16}/></button>
    </div>)}
    {ids.length === limit ? <p>Başqa elan əlavə etmək üçün seçdiklərinizdən birini çıxarın.</p> : <>
      <input type="search" aria-label="Vitrin üçün elan axtar" placeholder="Elan adı və ya nömrəsi" value={query}
        onChange={event => { setQuery(event.target.value); setCount(8); }}/>
      {matches.slice(0, count).map(item => <button type="button" key={item.id} onClick={() => {
        onChange([...ids, item.id]); setQuery("");
      }}><span>{item.title}</span><Plus size={17}/></button>)}
      {!matches.length && <p>Başqa uyğun elan yoxdur.</p>}
      {matches.length > count && <button type="button" onClick={() => setCount(count + 8)}>Daha çox göstər</button>}
    </>}
    <p>Seçim etməsəniz, elanlar avtomatik seçiləcək.</p>
  </details>;
}
