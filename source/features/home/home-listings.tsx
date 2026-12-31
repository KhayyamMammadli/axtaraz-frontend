"use client";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect,useRef,useState,type ReactNode } from "react";
import { useHybridList } from "@/components/hybrid-list";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import type { Listing } from "@/features/listings/data";
import type { FeedTab,HomeFeed } from "./feed-api";
import { appendPage, priorityFeed } from "./priority-feed";
import { useSession } from "@/features/auth/session";
import { useFavorites } from "@/features/favorites/favorites-store";
import { readViewedCategories, type ViewedCategory } from "./followed-recommendations";
import { FeedTabs } from "./feed-tabs";
import styles from "./home-listings.module.css";

type HomeListingsProps = {
 initial: HomeFeed | null;
 newest: HomeFeed | null;
 initialTab: FeedTab;
 banner: ReactNode;
 numberPreview?: readonly [Listing, Listing];
};

// Mark only the history entry from which a visitor actually opened a listing.
// Keep public cards in memory, not in the URL, local storage or the history payload.
type FeedPosition = { key: string; tab: FeedTab; group: HomeFeed | null; latest: HomeFeed | null; top: number; at: number };
let previousFeed: FeedPosition | undefined;

export function HomeListings({ initial, newest, initialTab, banner, numberPreview }: HomeListingsProps) {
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
 const [group, setGroup] = useState(initial);
 const [latest, setLatest] = useState(newest);
 const [pending, setPending] = useState(false);
 const [error, setError] = useState((initialTab === "latest" ? newest : initial) ? "" : "Elanlar yüklənmədi.");
 const request = useRef<AbortController | null>(null);

 useEffect(() => {
   const saved = previousFeed;
   if (!saved || saved.key !== history.state?.axtarFeed || Date.now() - saved.at > 600000) return;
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
     // The next pages of a random tab continue the order of its first page
     const seed = target !== "latest" && page > 1 && group?.seed ? `&seed=${group.seed}` : "";
     const response = await fetch(`/api/home-feed?tab=${target}&page=${page}${seed}`, { signal: controller.signal });
     const payload = await response.json();
     if (!response.ok || !Array.isArray(payload.items) || payload.page !== page) throw new Error();
     if (controller.signal.aborted) return;
     const update = target === "latest" ? setLatest : setGroup;
     update(current => appendPage(page === 1 ? null : current, payload));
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
   if (next === "latest") url.searchParams.set("feed", next);
   else url.searchParams.delete("feed");
   history.replaceState({ ...history.state, axtarList: null, axtarFeed: null }, "", url);
   setTab(next);
   setGroup(next === "premium" ? initial : null);
   if (!(next === "latest" && latest) && !(next === "premium" && initial)) void load(next, 1);
 }

 const interests = interest && interest.owner === customerId && favoritesReady && !sessionLoading
   ? { ...interest, favorites: ids } : undefined;
 const { items, ready: loaded, next, total, cursor } = priorityFeed(tab, group, latest, [], interests);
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
  <div className={`section-heading ${styles.heading}`}><h2>Elanlar</h2></div>
  <FeedTabs active={tab} onChange={change}/>
  {preview && <p id="nomre-kartlari" className={styles.previewNote}>Qeydiyyat nişanı və mobil nömrə yerli sınaq kartlarıdır.</p>}
  {/* Banners of the panel placement "home_feed" after every N ads; the static promo banner while it has none */}
  <ListingsWithBanners items={displayedItems.slice(0, limit)} previewIds={preview?.map(item => item.id)} placement="home_feed" gridClassName="listing-grid home-listings feed-grid" fallback={banner} priorityCount={2}/>
  {loaded&&!pending&&!displayedItems.length&&<p className="empty-state">Bu bölmədə hazırda elan yoxdur.</p>}
  {controls}
  {error && <div className={styles.more}>
    <p role="alert">{error}</p>
    <button type="button" onClick={() => loaded ? more() : void load(tab, 1)}>Yenidən cəhd et</button>
  </div>}
  {pending && !loaded && <LoadingSpinner size="inline" label="Elanlar yüklənir"/>}
 </>;
}
