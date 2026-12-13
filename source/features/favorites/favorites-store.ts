"use client";

import { useEffect, useSyncExternalStore } from "react";
import { dropFromTray, pushToTray, type FavoritePreview } from "./favorite-tray-store";
import { emptyFavorites,favoriteKinds, normalizeFavoriteIds, validFavoriteId, type FavoriteIds, type FavoriteKind } from "./types";

const legacyKey = "axtar.product-favorites.v1";
const changeKey = "axtar.favorites.changed";
const listeners = new Set<() => void>();
const initial = { ids: emptyFavorites, pending: [] as string[], removing: [] as string[], ready: false, error: null as { message: string } | null };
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
    try { legacyIds = normalizeFavoriteIds(JSON.parse(localStorage.getItem(legacyKey) || "[]")); } catch { /* Ignore invalid stored entries. */ }
    if (legacyIds.length) {
      let changed = false;
      for (const id of legacyIds) {
        if (ids.products.includes(id)) continue;
        try { ids = await toggleRequest("products", id); changed = true; }
        catch (error) { if ((error as { status?: number }).status !== 404) throw error; }
      }
      try { localStorage.removeItem(legacyKey); } catch { /* The cookie remains available. */ }
      if (changed) broadcastChange();
    }
    update({ ids, ready: true });
  } catch (error) {
    update({ ready: true, error: { message: error instanceof Error ? error.message : "Favoritlər yüklənmədi." } });
  }
}

function initialize() {
  if (initialized) return;
  initialized = true;
  const refresh = () => { void serialize(synchronize); };
  refresh();
  window.addEventListener("focus", refresh);
  window.addEventListener("storage", event => { if (event.key === changeKey) refresh(); });
}

export function useFavorites() {
  useEffect(initialize, []);
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

export function clearFavoriteError() {
  update({ error: null });
}

export function changeFavorite(kind: FavoriteKind, id: number, remove = false) {
  initialize();
  const key = `${kind}:${id}`;
  if (!validFavoriteId(id) || state.pending.includes(key)) return Promise.resolve(false);
  update({
    pending: [...state.pending, key],
    removing: remove ? [...state.removing, key] : state.removing,
    error: null,
  });
  return serialize(async () => {
    try {
      const ids = remove
        ? await requestIds(`/${favoriteKinds[kind].type}/${id}`, { method: "DELETE" })
        : await toggleRequest(kind, id);
      update({ ids });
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
export function useFavorite(kind: FavoriteKind, id: number, preview?: FavoritePreview) {
  const { ids, pending, ready } = useFavorites();
  const saved = ids[kind].includes(id);
  const busy = !ready || pending.includes(`${kind}:${id}`);
  return {
    saved,
    busy,
    toggle: (event?: { currentTarget: EventTarget | null }) => {
      if (busy) return Promise.resolve(false);
      if (saved) dropFromTray(kind, id);
      else if (preview) pushToTray(kind, id, preview, event?.currentTarget);
      return changeFavorite(kind, id).then(ok => {
        if (!ok && !saved) dropFromTray(kind, id);
        return ok;
      });
    },
    remove: () => changeFavorite(kind, id, true),
  };
}
