"use client";

import { isLocalGuideId } from "../posts/guide-ids";
import { useEffect, useSyncExternalStore } from "react";
import { localProductId, localProductsKey, readLocalProducts } from "./local-products";
import { hasFavorite, type FavoriteChange } from "./saved-lists";
import { dropFromTray, pushToTray, type FavoritePreview } from "./favorite-tray-store";
import { legacyFavoriteIds, favoriteLimit, pendingLegacyIds, emptyFavorites,favoriteKinds, normalizeFavoriteIds, validFavoriteId, type FavoriteIds, type FavoriteKind } from "./types";

const legacyKey = "axtar.product-favorites.v1";
const changeKey = "axtar.favorites.changed";
const listeners = new Set<() => void>();
const localPostsKey = "axtar.local-posts.v1";
function readLocalPosts(): number[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(localPostsKey) || "[]");
    return Array.isArray(entries) ? [...new Set(entries.filter(isLocalGuideId))] : [];
  } catch { return []; }
}

const initial = { localPostIds: [] as number[], localProducts: [] as string[], recent: null as FavoriteChange | null, skipped: 0, deferred: 0, ids: emptyFavorites, pending: [] as string[], removing: [] as string[], ready: false, error: null as { message: string } | null };
let state = initial;
let initialized = false;
let queue: Promise<unknown> = Promise.resolve();

function update(next: Partial<typeof state>) {
  state = { ...state, ...next };
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function serialize<T>(task: () => Promise<T>) {
  const next = queue.then(async () => await (navigator.locks ? navigator.locks.request("axtar-favorites", task) : task()));
  queue = next.catch(() => {});
  return next;
}

async function requestIds(path = "", init?: RequestInit): Promise<FavoriteIds> {
  const response = await fetch(`/api/favorites${path}`, { ...init, cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ids) {
    throw Object.assign(new Error(payload?.message || "Favorit sorğusu tamamlanmadı."), { status: response.status });
  }
  return {
    products: normalizeFavoriteIds(payload.ids.products),
    ownerships: normalizeFavoriteIds(payload.ids.ownerships),
    posts: normalizeFavoriteIds(payload.ids.posts),
  };
}

function toggleRequest(kind: FavoriteKind, id: number) {
  return requestIds("", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: favoriteKinds[kind].type, id }),
  });
}

function broadcastChange() {
  try { localStorage.setItem(changeKey, String(Date.now())); } catch { /* The cookie remains available. */ }
}

async function synchronize() {
  try {
    let ids = await requestIds();
    let legacyIds: number[] = [];
    let skipped = 0;
    let deferred = 0;
    try { legacyIds = legacyFavoriteIds(JSON.parse(localStorage.getItem(legacyKey) || "[]")); } catch { /* Ignore invalid stored entries. */ }
    if (legacyIds.length) {
      const original = [...legacyIds];
      let changed = false;
      for (const id of legacyIds) {
        if (ids.products.includes(id)) continue;
        // The cookie keeps the most recent 100. Do not evict a selection during migration.
        if (ids.products.length >= favoriteLimit) { deferred++; continue; }
        try { ids = await toggleRequest("products", id); changed = true; }
        catch (error) { if ((error as { status?: number }).status !== 404) throw error; skipped++; }
      }
      // Verify the persisted cookie, not just the mutation reply, before removing legacy IDs.
      if (changed) ids = await requestIds();
      try {
        const current = legacyFavoriteIds(JSON.parse(localStorage.getItem(legacyKey) || "[]"));
        const remaining = pendingLegacyIds(current, original, ids.products);
        if (remaining.length) localStorage.setItem(legacyKey, JSON.stringify(remaining));
        else localStorage.removeItem(legacyKey);
      } catch { /* Keep the original list when storage is unavailable. */ }
      if (changed) broadcastChange();
    }
    update({ ids, ready: true, skipped, deferred });
  } catch (error) {
    update({ ready: true, error: { message: error instanceof Error ? error.message : "Favoritlər yüklənmədi." } });
  }
}

function initialize() {
  if (initialized) return;
  initialized = true;
  const refresh = () => { void serialize(synchronize); };
  const refreshLocal = () => update({ localProducts: readLocalProducts(), localPostIds: readLocalPosts() });
  refreshLocal();
  refresh();
  window.addEventListener("focus", refresh);
  window.addEventListener("storage", event => { if (event.key === changeKey) refresh(); else if (!event.key || event.key === localProductsKey || event.key === localPostsKey) refreshLocal(); });
}

export function useFavorites() {
  useEffect(initialize, []);
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

export function dismissFavoriteChange() {
  update({ error: null, recent: null });
}

export function undoFavorite(change: FavoriteChange) {
  if (state.recent !== change) return Promise.resolve(false);
  dismissFavoriteChange();
  return changeFavorite(change.kind, change.id, change.added, true);
}

export function changeFavorite(kind: FavoriteKind, id: number | string, remove = false, undo = false) {
  initialize();
  const localPost = kind === "posts" && isLocalGuideId(id);
  if (localPost || (kind === "products" && localProductId(id))) {
    return serialize(async () => {
      try {
        const rows = (localPost ? readLocalPosts() : readLocalProducts()).filter(row => row !== id);
        if (!remove && rows.length >= favoriteLimit) {
          update({ error: { message: "Siyahı doludur. Əvvəlcə bir elanı çıxarın." } });
          return false;
        }
        const next = remove ? rows : [id, ...rows];
        localStorage.setItem(localPost ? localPostsKey : localProductsKey, JSON.stringify(next));
        const recent = undo ? null : { kind, id, added: !remove };
        update(localPost
          ? { localPostIds: readLocalPosts(), error: null, recent }
          : { localProducts: readLocalProducts(), error: null, recent });
        if (remove) dropFromTray(kind, id);
        return true;
      } catch {
        update({ error: { message: "Seçimi bu brauzerdə saxlamaq mümkün olmadı." } });
        return false;
      }
    });
  }
  const key = `${kind}:${id}`;
  if (!validFavoriteId(id) || state.pending.includes(key)) return Promise.resolve(false);
  update({
    pending: [...state.pending, key],
    removing: remove ? [...state.removing, key] : state.removing,
    error: null,
  });
  return serialize(async () => {
    try {
      if (undo || !remove) {
        // A second tab can add the item first. Never toggle a confirmed selection off.
        const current=await requestIds();
        if (current[kind].includes(id)!==remove) { update({ids:current});return true; }
      }
      const ids = remove
        ? await requestIds(`/${favoriteKinds[kind].type}/${id}`, { method: "DELETE" })
        : await toggleRequest(kind, id);
      const added=ids[kind].includes(id);
      update({ ids, recent: undo ? null : {kind,id,added} });
      if (remove) dropFromTray(kind, id);
      broadcastChange();
      return true;
    } catch (error) {
      update({ error: { message: error instanceof Error ? error.message : "Favorit yenilənmədi." } });
      return false;
    } finally {
      update({
        pending: state.pending.filter(value => value !== key),
        removing: state.removing.filter(value => value !== key),
      });
    }
  });
}

/**
 * preview (picture / title / link) is optional: with it, adding the item throws its picture into the favorite tray
 * at the bottom of the screen (favorite-tray.tsx); toggle(event) lets the picture fly from the clicked card.
 */
export function useFavorite(kind: FavoriteKind, rawId: number | string, preview?: FavoritePreview) {
  const favorites = useFavorites();
  const id = kind === "products" && localProductId(rawId) ? rawId : Number(rawId);
  const saved = hasFavorite(favorites, kind, id);
  const busy = !favorites.ready || favorites.pending.includes(`${kind}:${id}`);
  return {
    saved,
    busy,
    toggle: (event?: { currentTarget: EventTarget | null }) => {
      if (busy) return Promise.resolve(false);
      if (!saved && preview) pushToTray(kind, id, preview, event?.currentTarget);
      return changeFavorite(kind, id, saved).then(ok => {
        if (!ok && !saved) dropFromTray(kind, id);
        return ok;
      });
    },
  };
}
