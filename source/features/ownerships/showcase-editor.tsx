"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, LayoutGrid, Plus, X } from "lucide-react";
import { useSession } from "@/features/auth/session";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { trainingListings } from "./training-inventory";
import styles from "./showcase-editor.module.css";

type Contact = { id: number; title: string; ownerId: number; slug: string };
type Choice = { id: string; title: string; href: string };
type Props = {
  businessId: number;
  ownerId?: number;
  demo: boolean;
  contacts: Contact[];
  published?: number[];
};

const limit = 4;

export function showcaseChoices(businessId: number, contacts: Contact[], demo: boolean): Choice[] {
  if (demo && businessId === -1 && process.env.NODE_ENV === "development") {
    return trainingListings().filter(item => item.business?.id === businessId)
      .map(({ id, title, href }) => ({ id, title, href }));
  }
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
  if (!Number.isSafeInteger(businessId) || (businessId < 1 && businessId !== -1)) return;
  if (userId === undefined && businessId === -1 && process.env.NODE_ENV === "development") return "axtar:showcase:v1:demo:-1";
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

export function showcaseSearch(entries: Choice[], query: string) {
  const terms = normalizeCatalogText(query).split(/\s+/).filter(Boolean);
  return entries.filter(item => {
    const text = normalizeCatalogText(item.title + " " + item.id);
    return terms.every(term => text.includes(term));
  });
}

export function ShowcaseEditor({ businessId, ownerId, demo, contacts, published }: Props) {
  const { customer, loading, error } = useSession();
  const entries = useMemo(() => showcaseChoices(businessId, contacts, demo), [businessId, contacts, demo]);
  if (loading || (!demo && (error || !ownerId || ownerId !== customer?.id))) return null;
  const storageKey = showcaseKey(businessId, customer?.id);
  if (!storageKey || !entries.length) return null;
  return <OrderPreview key={storageKey} storageKey={storageKey} entries={entries} published={published}/>;
}

function OrderPreview({ storageKey, entries, published }: { storageKey: string; entries: Choice[]; published?: number[] }) {
  const editor = useRef<HTMLDetailsElement>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const panel = editor.current;
    if (!panel) return;
    function outside(event: Event) {
      if (panel?.open && !event.composedPath().includes(panel)) panel.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !panel?.open) return;
      event.preventDefault();
      panel.open = false;
      panel.querySelector("summary")?.focus();
    }
    document.addEventListener("click", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const [draft, setDraft] = useState<string[]>();
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    try {
      const value = sessionStorage.getItem(storageKey);
      const ids = value && JSON.parse(value);
      if (Array.isArray(ids) && ids.every(id => typeof id === "string")) setDraft(ids);
    } catch { setTemporary(true); }
  }, [storageKey]);
  const selected = showcaseOrder(entries, draft ?? published);
  const ids = selected.map(item => item.id);
  const available = showcaseSearch(entries, query).filter(item => !ids.includes(item.id));
  function change(next?: string[]) {
    setDraft(next);
    try {
      if (next) sessionStorage.setItem(storageKey, JSON.stringify(next));
      else sessionStorage.removeItem(storageKey);
      setTemporary(false);
    } catch { setTemporary(true); }
  }

  return <details ref={editor} className={styles.editor} onToggle={event => {
    if (!event.currentTarget.open) setQuery("");
  }}>
    <summary><LayoutGrid size={17} aria-hidden="true"/> Vitrini sırala
      <span>Önbaxış · {ids.length}/{limit}</span><ChevronDown size={17} aria-hidden="true"/>
    </summary>
    <div className={styles.body}>
      <p>{temporary ? "Səhifəni yenilədikdə seçimlər silinəcək." : "Seçdiyiniz sıra yalnız bu brauzer vərəqində görünür."} İctimai profil dəyişmir.</p>
      <div className={styles.columns}>
        <div>
          <label>Aktiv elanlar
            <input type="search" placeholder="Ada və ya nömrəyə görə axtar" value={query}
              onChange={event => setQuery(event.target.value)}/>
          </label>
          <div className={styles.choices}>
            {available.map(item => <button type="button" key={item.id} disabled={ids.length >= limit}
              onClick={() => change([...ids, item.id])}>
              <span>{item.title}</span><Plus size={17} aria-hidden="true"/><span className="sr-only">Vitrinə əlavə et</span>
            </button>)}
            {!available.length && <p>{query.trim() ? "Seçilməmiş uyğun elan yoxdur." : "Bütün elanlar seçilib."}</p>}
          </div>
        </div>
        <div>
          <strong>Vitrinin önbaxışı</strong>
          <ol className={styles.order} aria-live="polite" aria-label="Vitrindəki sıra">
            {selected.map((item, index) => <li key={item.id}>
              <span>{index + 1}</span>
              <a href={item.href} target="_blank" rel="noopener noreferrer">{item.title}</a>
              <button type="button" disabled={!index} aria-label={item.title + " · Yuxarı çək"}
                onClick={() => change(moveShowcase(ids,index,-1))}><ArrowUp size={16}/></button>
              <button type="button" disabled={index === ids.length - 1} aria-label={item.title + " · Aşağı çək"}
                onClick={() => change(moveShowcase(ids,index,1))}><ArrowDown size={16}/></button>
              <button type="button" aria-label={item.title + " · Vitrindən çıxar"}
                onClick={() => change(ids.filter(id => id !== item.id))}><X size={16}/></button>
            </li>)}
          </ol>
          <p role="status">{!ids.length ? "Sıranı görmək üçün 4-dək elan seçin." :
            ids.length === limit ? "4 elan seçilib. Başqasını əlavə etmək üçün birini çıxarın." : ids.length + " elan seçilib."}</p>
          {draft && <button type="button" className={styles.reset} onClick={() => { change(); setQuery(""); }}>İlkin sıraya qayıt</button>}
        </div>
      </div>
    </div>
  </details>;
}
