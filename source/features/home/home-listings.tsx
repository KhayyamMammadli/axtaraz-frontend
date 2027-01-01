"use client";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect,useRef,useState,type ReactNode } from "react";
import { useHybridList } from "@/components/hybrid-list";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import type { Listing } from "@/features/listings/data";
import type { FeedTab,HomeFeed } from "./feed-api";
import { readVipPage, type CombinedFeed } from "./vip-feed";
import { highlightGroups } from "@/features/search/result-highlights";
import { appendPage, priorityFeed } from "./priority-feed";
import { useSession } from "@/features/auth/session";
import { useFavorites } from "@/features/favorites/favorites-store";
import { readViewedCategories, type ViewedCategory } from "./followed-recommendations";
import { FeedTabs } from "./feed-tabs";
import styles from "./home-listings.module.css";

type HomeListingsProps = {
 initial: HomeFeed | null;
 first: HomeFeed | null;
 asOf: number;
 salePreview: boolean;
 local: Listing[];
 newest: HomeFeed | null;
 initialTab: FeedTab;
 banner: ReactNode;
 numberPreview?: readonly [Listing, Listing];
};

// Mark only the history entry from which a visitor actually opened a listing.
// Keep public cards in memory, not in the URL, local storage or the history payload.
type FeedPosition = { key: string; tab: FeedTab; group: HomeFeed | null; latest: HomeFeed | null; top: number; at: number };
let previousFeed: FeedPosition | undefined;

export function HomeListings({ initial, first, asOf, salePreview, newest, local, initialTab, banner, numberPreview }: HomeListingsProps) {
 const [tab, setTab] = useState(initialTab);
 const { ids, ready: favoritesReady } = useFavorites();
 const { customer, loading: sessionLoading } = useSession();
 const customerId = customer?.id;
 const [interest, setInterest] = useState<{ owner?: number; views: ViewedCategory[]; now: number }>();
 useEffect(() => {
   if (tab !== "recommended" || sessionLoading) {
     setInterest(undefined);
     return;
   }
   const now = Date.now();
   setInterest({ owner: customerId, views: readViewedCategories(now, customerId), now });
 }, [tab, customerId, sessionLoading]);
 const [group, setGroup] = useState(first);
 const [latest, setLatest] = useState(newest);
 const [pending, setPending] = useState(false);
 const [error, setError] = useState((initialTab === "latest" ? newest : first) ? "" : "Elanlar yüklənmədi.");
 const [now, setNow] = useState(asOf);
 const alignAfterSwitch = useRef(false);
 const request = useRef<AbortController | null>(null);

 useEffect(() => {
   const saved = previousFeed;
   if (!saved || saved.key !== history.state?.axtarFeed || Date.now() - saved.at > 600000) {
     // The streamed feed can arrive after the browser tried to resolve the fragment.
     if (window.location.hash !== "#listing-feed") return;
     const frame = requestAnimationFrame(() => document.getElementById("listing-feed")?.scrollIntoView({ behavior: "instant" }));
     return () => cancelAnimationFrame(frame);
   }
   setNow(Date.now());
   setTab(saved.tab);
   setGroup(saved.group);
   setLatest(saved.latest);
   setError("");
   const frame = requestAnimationFrame(() => {
     window.scrollTo({ top: saved.top, behavior: "instant" });
     previousFeed = undefined;
   });
   return () => cancelAnimationFrame(frame);
 }, []);

 useEffect(() => {
   function remember(event: MouseEvent) {
     if (!(event.target instanceof Element)) return;
     const link = event.target.closest<HTMLAnchorElement>(".home-listings a[href]");
     if (!link || link.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
     const key = String(performance.now());
     history.replaceState({ ...history.state, axtarFeed: key }, "");
     previousFeed = { key, tab, group, latest, top: window.scrollY, at: Date.now() };
   }
   document.addEventListener("click", remember);
   return () => document.removeEventListener("click", remember);
 }, [tab, group, latest]);

 async function load(target: FeedTab, page: number) {
   if (request.current) return;
   const controller = new AbortController();
   request.current = controller;
   setPending(true);
   setError("");
   try {
     async function read(source: FeedTab): Promise<HomeFeed> {
       if (target === "vip" && source === "premium" && page === 1 && initial) return initial;
       const cursorSeed = target === "vip" ? (group as CombinedFeed | null)?.seeds?.[source as "premium" | "vip"] : group?.seed;
       const seed = source !== "latest" && page > 1 && cursorSeed ? `&seed=${cursorSeed}` : "";
       const response = await fetch(`/api/home-feed?tab=${source}&page=${page}${seed}`, { signal: controller.signal });
       const payload = await response.json();
       if (!response.ok || !Array.isArray(payload.items) || payload.page !== page) throw new Error();
       return payload;
     }
     const payload = target === "vip" ? await readVipPage(page, page === 1 ? null : group, read) : await read(target);
     if (controller.signal.aborted) return;
     const update = target === "latest" ? setLatest : setGroup;
     setNow(Date.now());
     update(current => target === "vip" ? payload : appendPage(page === 1 ? null : current, payload));
   } catch {
     if (!controller.signal.aborted) setError("Elanlar yüklənmədi.");
   } finally {
     if (request.current === controller) {
       request.current = null;
       setPending(false);
     }
   }
 }

 function change(next: FeedTab) {
   if (next === tab) return;
   request.current?.abort();
   request.current = null;
   setPending(false);
   setError("");
   const url = new URL(window.location.href);
   if (next === "latest" || next === "vip" || next === "sale") url.searchParams.set("feed", next);
   else url.searchParams.delete("feed");
   history.replaceState({ ...history.state, axtarList: null, axtarFeed: null }, "", url);
   alignAfterSwitch.current = true;
   setTab(next);
   setNow(Date.now());
   if (next === "sale" && salePreview) { setGroup(first); return; }
   setGroup(next === "premium" ? initial : null);
   if (!(next === "latest" && latest) && !(next === "premium" && initial)) void load(next, 1);
 }

 useEffect(() => {
   if (!alignAfterSwitch.current || pending) return;
   alignAfterSwitch.current = false;
   const heading = document.getElementById("listing-feed");
   if (heading && heading.getBoundingClientRect().top < 60) heading.scrollIntoView({ behavior: "instant" });
 }, [tab, pending]);
 const interests = interest && interest.owner === customerId && favoritesReady && !sessionLoading
   ? { ...interest, favorites: ids } : undefined;
 const demo = salePreview && tab === "sale";
 const highlights = group && (tab === "vip" || tab === "sale")
   ? highlightGroups(tab === "sale" && !demo ? [...group.items, ...(latest?.items ?? []), ...local] : group.items, now)
   : null;
 const deadline = highlights?.next;
 useEffect(() => {
   if (!deadline || !Number.isFinite(deadline)) return;
   const timer = window.setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0, deadline - Date.now())));
   return () => window.clearTimeout(timer);
 }, [deadline, now]);
 const selected = highlights && group && (tab === "vip" || tab === "sale")
   ? { ...group, items: tab === "vip" ? [...highlights.groups.vip, ...group.items] : highlights.groups.sale } : group;
 const { items, ready: loaded, next, total, cursor } = priorityFeed(tab, selected, demo ? first : latest, demo ? [] : local, interests);
 const saleCount = tab === "sale" && selected ? selected.items.length : undefined;
 function more() {
   if (next) void load(next.tab, next.page);
 }
 const preview = tab === "premium" ? numberPreview : undefined;
 const displayedItems = preview ? [...items.slice(0, 1), ...preview, ...items.slice(1)] : items;
 const { limit, controls } = useHybridList({
   scope: "home:" + tab,
   available: displayedItems.length,
   total: total + displayedItems.length - items.length,
   nextPage: loaded ? cursor : undefined,
   loadMore: more,
   loading: pending && loaded,
   error,
 });
 return <>
  <div id="listing-feed" className={`section-heading ${styles.heading}`}><h2>Elanlar</h2></div>
  <FeedTabs active={tab} onChange={change}/>
  {demo && <p className={styles.previewNote}>Sınaq elanları · Qiymətlər nümunədir.</p>}
  {saleCount === 0 && next?.tab !== "sale" && <p className={styles.emptySale} role="status">Hazırda aktiv endirim yoxdur.</p>}
  {preview && <p id="nomre-kartlari" className={styles.previewNote}>Qeydiyyat nişanı və mobil nömrə yerli sınaq kartlarıdır.</p>}
  {/* Banners of the panel placement "home_feed" after every N ads; the static promo banner while it has none */}
  <ListingsWithBanners items={displayedItems.slice(0, limit)} priorityCount={2} dividerAt={saleCount} previewIds={(demo ? first?.items : preview)?.map(item => item.id)} placement="home_feed" gridClassName="listing-grid home-listings feed-grid" fallback={demo || !loaded ? undefined : banner}/>
  {loaded&&!pending&&!displayedItems.length&&<p className="empty-state">Bu bölmədə hazırda elan yoxdur.</p>}
  {controls}
  {error && <div className={styles.more}>
    <p role="alert">{error}</p>
    <button type="button" onClick={() => loaded ? more() : void load(tab, 1)}>Yenidən cəhd et</button>
  </div>}
  {pending && !loaded && <LoadingSpinner size="inline" label="Elanlar yüklənir"/>}
 </>;
}
