"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useState } from "react";
import { ListingCard } from "@/features/listings/listing-card";
import type { Listing } from "@/features/listings/data";
import { OwnershipCard } from "@/features/ownerships/ownership-card";
import type { Ownership } from "@/features/ownerships/api";
import { PostCard } from "@/features/posts/post-card";
import type { BlogPost } from "@/features/posts/api";
import { useFavorites } from "./favorites-store";
import { favoriteKinds, type FavoriteKind } from "./types";
import styles from "./favorites.module.css";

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

export function FavoritesPage() {
  const [kind, setKind] = useState<FavoriteKind>("products");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const { ids, ready, removing } = useFavorites();
  const totalPages = Math.max(1, Math.ceil(ids[kind].length / favoriteKinds[kind].pageSize));
  const pageNumber = Math.min(page, totalPages);
  const viewKey = `${kind}:${page}:${retry}`;
  const idsKey = ids[kind].join(",");
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    fetch(`/api/favorites/${kind}?page=${pageNumber}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data)) throw new Error(payload.message || "Favoritlər yüklənmədi.");
        if (!controller.signal.aborted) setResult({ viewKey, idsKey, data: payload.data, lastPage: payload.lastPage });
      }).catch(error => {
        if (controller.signal.aborted) return;
        setResult(previous => {
          const retained = previous?.viewKey === viewKey ? previous : undefined;
          return { viewKey, idsKey, data: retained?.data ?? [], lastPage: retained?.lastPage ?? 1, error: error.message };
        });
      });
    return () => controller.abort();
  }, [ready, kind, pageNumber, viewKey, idsKey]);

  const current = result?.viewKey === viewKey ? result : undefined;
  const removals = new Set(removing);
  const visibleIds = new Set(ids[kind].filter(id => !removals.has(`${kind}:${id}`)));
  const items = current?.data.filter(item => visibleIds.has(Number(item.id))) ?? [];
  const lastPage = Math.min(current?.lastPage ?? 1, totalPages);
  const showEmpty = visibleIds.size === 0 || (current?.idsKey === idsKey && visibleIds.size === ids[kind].length);
  return <div className={`page-shell-wide ${styles.page}`}>
    <h1 className={styles.title}>Favoritlər</h1>
    <div className={styles.tabs} role="tablist" aria-label="Favorit kateqoriyaları">
      {tabs.map(tab => <button type="button" key={tab.kind} role="tab" aria-selected={kind === tab.kind}
        className={kind === tab.kind ? styles.activeTab : ""} onClick={() => { setKind(tab.kind); setPage(1); }}>
        {tab.title}<span>{ready ? ids[tab.kind].filter(id => !removals.has(`${tab.kind}:${id}`)).length : "–"}</span>
      </button>)}
    </div>
    {!current && <LoadingSpinner label="Favoritlər yüklənir" size="page"/>}
    {current?.error && <div role="alert"><p>{current.error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Yenidən cəhd et</button></div>}
    {current && (items.length === 0
      ? !current.error && showEmpty && <p className={styles.empty}>Bu bölmədə favorit yoxdur.</p>
      : kind === "products" ? <div className={`${styles.grid} listing-grid`}>
        {(items as Listing[]).map(listing => <ListingCard key={listing.id} listing={listing} favoriteRemoval/>)}
      </div> : kind === "ownerships" ? <div className={`${styles.grid} business-grid`}>
        {(items as Ownership[]).map(business => <OwnershipCard key={business.id} favoriteRemoval ownership={{
          id: String(business.id), name: business.title, count: String(business.products_count ?? 0),
          image: business.cover_image || business.images?.[0] || business.main_image || "",
          avatar: business.main_image || business.main_image_full || undefined,
        }}/>)}
      </div> : <div className={`${styles.grid} ${styles.blogGrid}`}>
        {(items as BlogPost[]).map(post => <PostCard key={post.id} post={post} favoriteRemoval/>)}
      </div>)}
    {current && (lastPage > 1 || pageNumber > 1) && <nav className={styles.pagination} aria-label="Favorit səhifələri">
      <button type="button" disabled={pageNumber <= 1} onClick={() => setPage(pageNumber - 1)}>Əvvəlki</button>
      <span>{pageNumber} / {lastPage}</span>
      <button type="button" disabled={pageNumber >= lastPage} onClick={() => setPage(pageNumber + 1)}>Növbəti</button>
    </nav>}
  </div>;
}
