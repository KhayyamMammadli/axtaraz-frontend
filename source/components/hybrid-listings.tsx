"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import { formatCount } from "@/features/filters/format-count";
import { FeedTabs } from "@/features/home/feed-tabs";
import type { Listing } from "@/features/listings/data";
import { useViewedListings } from "@/features/listings/use-viewed-listings";
import { viewState } from "@/features/listings/viewed-listings";
import { ListingCard } from "@/features/listings/listing-card";
import { highlightGroups, splitHighlights, type HighlightTab } from "@/features/search/result-highlights";
import { useHybridList } from "./hybrid-list";
import styles from "./hybrid-listings.module.css";

export type SearchGrid = {
  items: Listing[];
  total: number;
  nextPage?: number;
  loadMore?: () => void;
  loading?: boolean;
  error?: string;
  scope: string;
  asOf: number;
  moreHighlights?: Promise<Listing[]>;
};

function useHighlights({ items, moreHighlights, asOf }: SearchGrid, visible: (item: Listing) => boolean) {
  const [extra, setExtra] = useState<{ source: Promise<Listing[]>; rows: Listing[] }>();
  const [now, setNow] = useState(asOf);
  useEffect(() => {
    if (!moreHighlights) return;
    let active = true;
    moreHighlights.then(rows => { if (active) setExtra({ source: moreHighlights, rows }); });
    return () => { active = false; };
  }, [moreHighlights]);
  const rows = extra && extra.source === moreHighlights ? extra.rows : undefined;
  const data = useMemo(() => highlightGroups(rows ? items.concat(rows.filter(visible)) : items, now), [items, rows, visible, now]);
  useEffect(() => {
    if (!Number.isFinite(data.next)) return;
    const id = setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0, data.next - Date.now())));
    return () => clearTimeout(id);
  }, [data.next, now]);
  return data;
}

export function HybridListings({ sort, photo, ...results }: SearchGrid & { sort?: ReactNode; photo?: boolean }) {
  const { nextPage, scope } = results;
  const views = useViewedListings();
  const [hide, setHide] = useState(false);
  const visible = useMemo(() => (item: Listing) => !hide || viewState(views, item) !== "seen", [hide, views]);
  const items = useMemo(() => hide ? results.items.filter(visible) : results.items, [results.items, hide, visible]);
  const hidden = results.items.length - items.length;
  const total = Math.max(items.length, results.total - hidden);
  const { groups, tabs } = useHighlights({ ...results, items }, visible);
  const [selection, setSelection] = useState<{ tab: HighlightTab; expanded: boolean; count: number }>();
  const active = selection && tabs.includes(selection.tab) ? selection.tab : tabs[0];
  const expanded = selection?.tab === active && selection?.expanded;
  const group = active ? groups[active] : [];
  const panel = useId();
  const grid = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(5);
  useLayoutEffect(() => {
    const node = grid.current;
    if (!node) return;
    const measure = () => {
      const tracks = getComputedStyle(node).gridTemplateColumns.split(" ").filter(track => track.endsWith("px"));
      if (tracks.length) setColumns(tracks.length);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);

  const batch = 60;
  const { featured, remaining } = splitHighlights(items, group, expanded ? selection.count : columns);
  const regularTotal = Math.max(remaining.length, total - featured.length);
  const { limit, controls } = useHybridList({ scope, total: regularTotal, nextPage, loadMore: results.loadMore, loading: results.loading, error: results.error, available: remaining.length });
  const cards = (list: Listing[]) => list.map(item => <ListingCard key={item.id} listing={item}
    badges={photo && "score" in item && typeof item.score === "number"
      ? [Math.round(Math.min(1, Math.max(0, item.score)) * 100) + "% uyğun"] : undefined} />);

  function select(tab: HighlightTab, open: boolean) {
    setSelection({ tab, expanded: open, count: batch });
  }

  const onlyHighlights = remaining.length === 0 && !nextPage;
  const heading = <div className={styles.heading}>
    <h2>Elanlar <span>· {formatCount(total)}</span></h2>
    {sort}
  </div>;
  return <>
    {(views.size > 0 || hide) && <div className={styles.history}>
      <label><input type="checkbox" checked={hide} onChange={e => setHide(e.currentTarget.checked)} />Baxdıqlarımı gizlət</label>
      {hide && hidden > 0 && <span role="status">{formatCount(hidden)} elan gizlədildi</span>}
    </div>}
    {onlyHighlights && !photo && heading}
    {hidden > 0 && !items.length && !nextPage && !active && <div className={styles.allSeen} role="status">
      Bu elanların hamısına baxmısınız.
      <button type="button" onClick={() => setHide(false)}>Hamısını göstər</button>
    </div>}
    {active && <section className={styles.highlights} aria-label="Seçilən elanlar">
      <div className={styles.bar}>
        <FeedTabs active={active} visible={tabs} panel={panel} onChange={tab => select(tab, tab !== "vip")} />
        {group.length > columns && (active === "vip" || active === tabs[0]) && <button type="button" className={styles.toggle}
          aria-controls={panel} aria-expanded={Boolean(expanded)} onClick={() => select(active, !expanded)}>
          {expanded ? "Daha az" : "Hamısı"} <ChevronDown size={15} aria-hidden="true"/>
        </button>}
      </div>
      <div role="tabpanel" id={panel} aria-labelledby={panel + active}>
        <div className="listing-grid" ref={grid}>{cards(featured)}</div>
        {expanded && featured.length < group.length && <button type="button" className={styles.more}
          onClick={() => setSelection({ tab: active, expanded: true, count: featured.length + batch })}>
          Daha çox göstər <ChevronDown size={15} aria-hidden="true"/>
        </button>}
      </div>
    </section>}
    {!onlyHighlights && (!photo || active) && heading}
    {remaining.length > 0 && (photo ? <div className="listing-grid">{cards(remaining.slice(0, limit))}</div>
      : <ListingsWithBanners items={remaining.slice(0, limit)} placement="list_feed" />)}
    {controls}
  </>;
}
