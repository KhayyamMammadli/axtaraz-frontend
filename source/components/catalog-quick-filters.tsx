"use client";

import { SearchMark } from "@/components/search-mark";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { APARTMENT_TRANSACTION_FIELD, APARTMENTS_CATEGORY, getPropertyFilterFields } from "@/features/search/property-filter-fields";
import { getTransportFilterFields, TRANSPORT_CARS_CATEGORY } from "@/features/search/transport-filter-fields";
import { loadCatalogCarMakes } from "./catalog-panel-data";
import styles from "./catalog-panel-desktop.module.css";

export function getCatalogQuickFilter(categoryId: number) {
  const id = String(categoryId);
  if (id === TRANSPORT_CARS_CATEGORY) return "make";
  if (id === APARTMENTS_CATEGORY) return "transaction";
}

type QuickFilter = NonNullable<ReturnType<typeof getCatalogQuickFilter>>;
type Choices = Readonly<Record<string, string>>;

function searchText(value: string) {
  return value.toLocaleLowerCase("az").normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/ı/g, "i").replace(/ə/g, "e").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function CatalogQuickFilters({ kind, categoryId, close, focusParent, moveWithinColumn }: {
  kind: QuickFilter;
  categoryId: number;
  close: () => void;
  focusParent: () => void;
  moveWithinColumn: (event: KeyboardEvent<HTMLUListElement>) => void;
}) {
  const make = kind === "make";
  const field = make ? getTransportFilterFields(TRANSPORT_CARS_CATEGORY).find(field => field.kind === "make")
    : getPropertyFilterFields(APARTMENTS_CATEGORY).find(field => field.id === APARTMENT_TRANSACTION_FIELD);
  const [makes, setMakes] = useState<Choices>();
  const [failed, setFailed] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!make) return;
    let active = true;
    loadCatalogCarMakes().then(options => {
      if (active) setMakes(options);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [make, revision]);

  useEffect(() => {
    if (!field || make) return;
    const controller = new AbortController();
    // Do not fetch counts while the pointer merely passes the apartment row.
    const timer = setTimeout(() => {
      for (const value of Object.keys(field.options ?? {})) {
        const params = new URLSearchParams({ category: String(categoryId), [`a${field.id}`]: value });
        void fetch("/api/search/result-count?" + params, { signal: controller.signal })
          .then(response => response.ok ? response.json() : null)
          .then(data => {
            if (!controller.signal.aborted && Number.isSafeInteger(data?.count)) {
              setCounts(current => ({ ...current, [value]: data.count }));
            }
          }).catch(() => { /* Links remain usable without counts. */ });
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [field, make, categoryId]);

  if (!field) return null;
  const options = Object.entries(makes ?? field.options ?? {});
  const terms = searchText(query).split(" ").filter(Boolean);
  const visible = make ? options.filter(([, label]) => terms.every(term => searchText(label).includes(term)))
    .sort(([, first], [, second]) => first.localeCompare(second, "az")) : options;
  const loading = make && !makes && !failed;

  return <div className={styles.quickFilters}>
    {make && <label className={styles.makeSearch}>
      <SearchMark size={17} />
      <input ref={search} type="search" placeholder="Marka axtar" aria-label="Marka axtar" data-catalog-search
        value={query} onChange={event => {
          setQuery(event.target.value);
          if (list.current) list.current.scrollTop = 0;
        }} onKeyDown={event => {
          if (event.key === "ArrowLeft" && !query) { event.preventDefault(); focusParent(); return; }
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          list.current?.querySelector("a")?.focus();
        }} />
    </label>}
    {loading && <p className={styles.filterStatus}><LoadingSpinner size="inline" label="Markalar yüklənir" /> Markalar yüklənir…</p>}
    {failed && <p className={styles.filterStatus} role="status">Tam marka siyahısı yüklənmədi.{" "}
      <button type="button" onClick={() => { setFailed(false); setRevision(value => value + 1); }}>Yenidən cəhd et</button>
    </p>}
    <ul ref={list} className={`${styles.rows} ${styles.levelRows} ${styles.scrollbar}`}
      aria-label={make ? "Avtomobil markaları" : "Mənzil elanının növü"}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          focusParent();
        } else if (event.key === "ArrowUp" && search.current && document.activeElement === list.current?.querySelector("a")) {
          event.preventDefault();
          search.current.focus();
        } else moveWithinColumn(event);
      }}>
      {visible.map(([value, label]) => {
        const params = new URLSearchParams({ category: String(categoryId), [`a${field.id}`]: value });
        return <li key={value}>
          <Link href={`/full-search?${params}`} className={styles.row} data-catalog-row
            prefetch={false} onNavigate={close}>{label}
              {counts[value] !== undefined && <small>{counts[value] === 0 ? "Elan yoxdur" : counts[value] + " elan"}</small>}
            </Link>
        </li>;
      })}
      {!make && Object.values(counts).includes(0) && <li className={styles.filterStatus}>
        <Link href={"/full-search?category=" + categoryId} prefetch={false} onNavigate={close}>Bütün mənzillərə bax</Link>
      </li>}
      {!visible.length && !loading && !failed && <li className={styles.filterStatus} role="status">Uyğun marka tapılmadı.</li>}
    </ul>
  </div>;
}
