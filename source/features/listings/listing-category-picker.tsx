"use client";

import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadCatalog } from "@/components/catalog-panel-data";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
import { SearchMark } from "@/components/search-mark";
import { postingDestination } from "./posting-fields";
import { otherChoice } from "./catalog-additions";
import type { CatalogCategory } from "./catalog-tree";
import { postingGroups, postingIndex, findPostingCategories, type PostingCategory } from "./category-picker-data";
import styles from "./listing-category-picker.module.css";

function Picture({ id, topic }: { id: number; topic?: string }) {
  const Icon = getCatalogCategoryIcon(id);
  return <span className={styles.art} aria-hidden="true">
    <CatalogPhotoIcon categoryId={topic ? "topic-" + topic : id} size={41} fallback={<Icon size={24} />} />
  </span>;
}

export function ListingCategoryPicker({ options, value, topic, onChange, disabled, loading }: {
  options: PostingCategory[]; value: string; topic?: string; onChange: (value: string, topic?: string) => void; disabled: boolean; loading: boolean;
}) {
  const [roots, setRoots] = useState<CatalogCategory[]>();
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [parent, setParent] = useState<number>();
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const selected = options.find(o => o.value === value && o.topic === topic);
  const open = editing || !selected;
  useEffect(() => {
    let mounted = true;
    loadCatalog().then(tree => { if (mounted) setRoots(tree); }).catch(() => { if (mounted) setRoots([]); });
    return () => { mounted = false; };
  }, []);
  const groups = useMemo(() => roots ? postingGroups(options, roots) : [], [options, roots]);
  const index = useMemo(() => postingIndex(options.filter(o => postingDestination(o.value, options) === o.value)), [options]);
  const group = groups.find(g => g.id === parent);
  const results = query.trim() ? findPostingCategories(index, query) : group?.entries;
  useEffect(() => { if (list.current) list.current.scrollTop = 0; }, [query, parent]);

  function reset() {
    setQuery("");
    setParent(undefined);
    setEditing(false);
  }
  function pick(option: PostingCategory) {
    onChange(option.value, option.topic);
    reset();
    requestAnimationFrame(() => document.getElementById("listing-category")?.focus({ preventScroll: true }));
  }
  function revealTop() {
    if (picker.current?.closest("[data-choosing]")) window.scrollTo({ top: 0, behavior: "instant" });
    else picker.current?.scrollIntoView({ block: "nearest" });
  }
  function back() {
    revealTop();
    if (query) setQuery("");
    else if (group) setParent(undefined);
    else reset();
    search.current?.focus({ preventScroll: true });
  }

  const showHelp = query.trim() && index.some(({ option }) => otherChoice(option.label)) && (!results?.length || results.some(option => !otherChoice(option.label)));
  return <div ref={picker} className={styles.picker}>
    <select name="category" required disabled={disabled} tabIndex={-1} aria-hidden="true" value={value}
      onChange={event => onChange(event.target.value)} onInvalid={event => {
        event.preventDefault();
        if (event.currentTarget.form?.querySelector(":invalid") === event.currentTarget) search.current?.focus();
      }} className={styles.native}>
      <option value="" />{options.filter(o => !o.topic).map(o => <option key={o.value} value={o.value} hidden={o.currentOnly}>{o.label}</option>)}
    </select>
    {!open && selected ? <button type="button" className={styles.row} disabled={disabled} id="listing-category"
      onClick={() => { setEditing(true); requestAnimationFrame(() => search.current?.focus()); }}>
      <Picture id={Number(selected.value)} topic={selected.topic} /><span>{selected.label}</span><span className={styles.change}>Dəyiş</span>
    </button> : <>
      <div className={styles.search}>
        <SearchMark size={18} />
        <input ref={search} id="listing-category" type="search" autoComplete="off" disabled={disabled}
          placeholder={loading ? "Kateqoriyalar yüklənir…" : "Məhsul və ya kateqoriya axtar"}
          aria-controls="listing-categories" value={query} onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); back(); }
            if (event.key === "Enter" || event.key === "ArrowDown") {
              event.preventDefault();
              if (event.key === "Enter" && results?.length === 1) pick(results[0]);
              else list.current?.querySelector("button")?.focus();
            }
          }} />
        {(query || selected) && <button type="button" aria-label={query ? "Axtarışı təmizlə" : "Seçimi bağla"}
          onClick={() => query ? back() : reset()}><X size={18} /></button>}
      </div>
      {group && !query && <button type="button" className={styles.back} onClick={back}>
        <ChevronLeft size={17} />{group.title}
      </button>}
      <div className={styles.list} ref={list} id="listing-categories" onKeyDown={event => {
        if (event.key === "Escape") { event.preventDefault(); back(); }
      }}>
        {!results && !roots && !loading && <p role="status">Kateqoriyalar yüklənir…</p>}
        {results ? results.map(option => {
          const parts = option.label.split(/\s*\/\s*/);
          const title = parts.pop();
          return <button type="button" key={option.topic ?? option.value} className={styles.row} onClick={() => pick(option)}>
            <Picture id={Number(option.value)} topic={option.topic} />
            <span>{title}
              {query && parts.length > 0 && <small>{parts.join(" / ")}</small>}
            </span>
            {selected === option ? <Check size={18} /> : <ChevronRight size={16} />}
          </button>;
        }) : groups.map(({ id, title, entries }) => <button type="button" key={id} className={styles.row}
          onClick={() => {
            if (entries.length === 1) pick(entries[0]);
            else {
              setParent(id);
              requestAnimationFrame(() => {
                revealTop();
                list.current?.querySelector("button")?.focus({ preventScroll: true });
              });
            }
          }}>
          <Picture id={id} /><span>{title}</span><ChevronRight size={16} />
        </button>)}
        {query.trim() && !results?.length && <p role="status">Kateqoriya tapılmadı. Daha qısa ad yazın.</p>}
      </div>
      {showHelp &&
        <button type="button" className={styles.help} onClick={() => {
          setQuery("Digər");
          search.current?.focus({ preventScroll: true });
        }}>Uyğun kateqoriya tapa bilmədiniz? <ChevronRight size={16} /></button>}
    </>}
  </div>;
}
