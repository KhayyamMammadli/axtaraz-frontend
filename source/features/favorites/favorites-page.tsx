"use client";

import { Check, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import Link from "next/link";
import { useSession } from "@/features/auth/session";
import { favoriteLocation } from "./saved-lists";
import { FollowedSellers } from "./seller-controls";
import { DiscountNotice } from "./discount-notice";
import { Collections } from "./collections";
import { SavedTracking } from "@/features/plus/saved-tracking";
import { searchSubscriptionsEnabled } from "@/features/plus/availability";
import { SavedSearches } from "./saved-searches";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useState } from "react";
import { ListingCard } from "@/features/listings/listing-card";
import type { Listing } from "@/features/listings/data";
import { BusinessCard } from "@/features/home/premium-businesses-carousel";
import type { Ownership } from "@/features/ownerships/api";
import { PostCard } from "@/features/posts/post-card";
import type { BlogPost } from "@/features/posts/api";
import { useFavorites } from "./favorites-store";
import { favoriteKinds, type FavoriteKind } from "./types";
import styles from "./favorites.module.css";

const emptySections = {
  products: { text: "Hələ elan saxlamamısınız.", href: "/full-search", label: "Elanlara bax" },
  ownerships: { text: "Hələ biznes saxlamamısınız.", href: "/ownerships", label: "Bizneslərə bax" },
  posts: { text: "Hələ bloq yazısı saxlamamısınız.", href: "/posts", label: "Bloqlara bax" },
} as const;

function RemovalHint({ kind }: { kind: FavoriteKind }) {
  return <p className={styles.removalHint}>
    {kind === "ownerships" ? <>
      <Check size={16} strokeWidth={2.5} aria-hidden="true"/>
      <span>İzləməni dayandırmaq üçün <strong>«İzlənir»</strong> düyməsinə basın.</span>
    </> : <>
      <Heart size={15} fill="currentColor" aria-hidden="true"/>
      <span>{kind === "products" ? "Elanı" : "Bloqu"} siyahıdan çıxarmaq üçün ürəyə basın.</span>
    </>}
  </p>;
}

const tabs = [
  { kind: "products", title: "Elanlar" },
  { kind: "ownerships", title: "Bizneslər" },
  { kind: "posts", title: "Bloqlar" },
] as const;

type Rows = {
  products: Listing[];
  ownerships: Ownership[];
  posts: BlogPost[];
};
type Result = { viewKey: string; idsKey: string; data: Rows[FavoriteKind]; lastPage: number; error?: string };

export function FavoritesPage({ localCatalog = [], localPosts = [] }: { localCatalog?: Listing[]; localPosts?: BlogPost[] }) {
  const [kind, setKind] = useState<FavoriteKind>("products");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const { ids, localProducts, localPostIds, ready, removing, skipped, deferred } = useFavorites();
  const { customer,loading } = useSession();
  const [initialized,setInitialized]=useState(false);
  useEffect(()=>{
    function restore() {
      const next=favoriteLocation(window.location.search);
      setKind(next.kind);setPage(next.page);setInitialized(true);
    }
    restore();
    window.addEventListener("popstate",restore);
    return ()=>window.removeEventListener("popstate",restore);
  },[]);
  function navigate(next:FavoriteKind,number:number,replace=false){
    const url=new URL(window.location.href);
    url.searchParams.set("kind",next);
    if(number>1)url.searchParams.set("page",String(number));else url.searchParams.delete("page");
    if(replace)window.history.replaceState(null,"",url);else window.history.pushState(null,"",url);
    setKind(next);setPage(number);
  }
  const changePage = (value: number) => { navigate(kind, value); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const section = emptySections[kind];
  const lookup = new Map(localCatalog.map(item => [item.id, item]));
  const postLookup = new Map(localPosts.map(item => [item.id, item]));
  const local = {
    products: localProducts.flatMap(id => lookup.get(id) ?? []),
    posts: localPostIds.flatMap(id => postLookup.get(id) ?? []),
    ownerships: [],
  };
  const savedLocal = local[kind];
  const localCount = savedLocal.length;
  const pageSize = favoriteKinds[kind].pageSize;
  const remotePages = Math.ceil(ids[kind].length / pageSize);
  const localPages = Math.ceil(localCount / pageSize);
  const totalPages = Math.max(1, remotePages, localPages);
  const pageNumber = Math.min(page, totalPages);
  const viewKey = `${kind}:${pageNumber}`;
  const idsKey = ids[kind].join(",");
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    if (!ready || !initialized) return;
    if(page!==pageNumber)navigate(kind,pageNumber,true);
    if (pageNumber > remotePages) {
      setResult({ viewKey, idsKey, data: [], lastPage: remotePages });
      return;
    }
    const controller = new AbortController();
    fetch(`/api/favorites/${kind}?page=${pageNumber}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data)) throw new Error(payload.message || "Seçilmişlər yüklənmədi.");
        if (!controller.signal.aborted) setResult({ viewKey, idsKey, data: payload.data, lastPage: payload.lastPage });
      }).catch(error => {
        if (controller.signal.aborted) return;
        setResult(previous => {
          const retained = previous?.viewKey === viewKey ? previous : undefined;
          return { viewKey, idsKey, data: retained?.data ?? [], lastPage: retained?.lastPage ?? 1, error: error.message };
        });
      });
    return () => controller.abort();
  }, [initialized,ready,kind,page,pageNumber,viewKey,idsKey,retry,remotePages]);

  const current = result?.viewKey === viewKey ? result : undefined;
  const removals = new Set(removing);
  const visibleIds = new Set(ids[kind].filter(id => !removals.has(`${kind}:${id}`)));
  const remote = current?.data.filter(item => visibleIds.has(Number(item.id))) ?? [];
  const items = localCount ? [...savedLocal.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), ...remote] : remote;
  const lastPage = Math.max(localPages, Math.min(current?.lastPage ?? 1, totalPages));
  const showEmpty = visibleIds.size === 0 || (current?.idsKey === idsKey && visibleIds.size === ids[kind].length);
  return <div className={`page-shell-wide ${styles.page}`}>
    <h1 className={styles.title}>Seçilmişlər</h1>
    {!loading && <p className={styles.deviceNote}>Seçilmişlər bu brauzerdə saxlanır. Eyni brauzeri işlədən digər şəxslər də siyahını görə bilər.</p>}
    {deferred>0 && <p role="status">Siyahı doludur. Əvvəlki siyahıdan {deferred} elan yer açılana qədər bu brauzerdə ayrıca saxlanır.</p>}
    {skipped>0 && <p role="status">Əvvəlki siyahıda {skipped} elan artıq əlçatan deyil.</p>}
    <FollowedSellers />
    <SavedTracking />
    {!loading && <Collections key={"collection-"+(customer?.id || "guest")} owner={customer?.id}/>}
    {searchSubscriptionsEnabled && !loading && <SavedSearches key={customer?.id || "guest"} owner={customer?.id}/>}
    <div className={styles.tabs} role="tablist" aria-label="Seçilmişlər">
      {tabs.map((tab, index) => <button type="button" key={tab.kind} role="tab" aria-selected={kind === tab.kind}
        tabIndex={kind === tab.kind ? 0 : -1}
        onKeyDown={event => {
          const target = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length,
            Home: 0, End: tabs.length - 1 }[event.key];
          if (target === undefined) return;
          event.preventDefault();
          event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
          if (target !== index) navigate(tabs[target].kind, 1);
        }}
        className={kind === tab.kind ? styles.activeTab : ""} onClick={() => { if (tab.kind !== kind || page !== 1) navigate(tab.kind, 1); }}>
        {tab.title}<span>{ready ? local[tab.kind].length + ids[tab.kind].filter(id => !removals.has(`${tab.kind}:${id}`)).length : "–"}</span>
      </button>)}
    </div>
    {!current && <LoadingSpinner label="Seçilmişlər yüklənir" size="page"/>}
    {current?.error && <div role="alert"><p>{current.error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Yenidən cəhd et</button></div>}
    {current && kind === "products" && !loading && <DiscountNotice key={customer?.id ?? "guest"} items={items as Listing[]} owner={customer?.id}/>}
    {current && items.length > 0 && <RemovalHint kind={kind}/>}
    {current && (items.length === 0
      ? !current.error && showEmpty && <div className={styles.empty}>
          <p role="status">{visibleIds.size === 0 ? section.text : "Saxladığınız məzmun artıq əlçatan deyil."}</p>
          <Link prefetch={false} href={section.href} className={styles.browse}>{section.label}</Link>
        </div>
      : kind === "products" ? <div className={`${styles.grid} listing-grid feed-grid`}>
        {(items as Listing[]).map(listing => <ListingCard key={listing.id} listing={listing}/>)}
      </div> : kind === "ownerships" ? <div className="business-grid directory-business-grid bcard-grid">
        {(items as Ownership[]).map(business => <BusinessCard key={business.id} business={business} showcase/>)}
      </div> : <div className={`${styles.grid} ${styles.blogGrid}`}>
        {(items as BlogPost[]).map(post => <PostCard key={post.id} post={post}/>)}
      </div>)}
    {current && (lastPage > 1 || pageNumber > 1) && <nav className={styles.pagination} aria-label="Seçilmişlərin səhifələri">
      <button type="button" disabled={pageNumber <= 1} onClick={() => changePage(pageNumber - 1)}><ChevronLeft size={17}/>Əvvəlki</button>
      <span className={styles.pageInfo}><b>{pageNumber}</b> / {lastPage}</span>
      <button type="button" disabled={pageNumber >= lastPage} onClick={() => changePage(pageNumber + 1)}>Növbəti<ChevronRight size={17}/></button>
    </nav>}
  </div>;
}
