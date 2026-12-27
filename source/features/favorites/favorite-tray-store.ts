"use client";

/*
 * Favorite tray (favorite-tray.tsx): the small blurred box at the bottom of the screen that every heart / "İzlə" click
 * throws the item's picture into. It keeps the last items the visitor saved (ads, businesses, posts) in localStorage,
 * so the earlier ones are still there when the next one comes in; the favorite ids themselves stay in favorites-store.
 */
import { useSyncExternalStore } from "react";
import { isSavedTarget } from "./saved-lists";
import type { FavoriteKind } from "./types";

export const TRAY_MAX = 8;
const storageKey = "axtar.favorite-tray.v1";

export type FavoritePreview = { title: string; image?: string | null; href: string };
export type TrayItem = FavoritePreview & { kind: FavoriteKind; id: number | string; key: string };
/** The click the newest item came from: the picture flies from this rectangle into the tray */
export type TrayFlight = { key: string; from: { left: number; top: number; width: number; height: number } | null; at: number };

type TrayState = { items: TrayItem[]; open: boolean; flight: TrayFlight | null };

const initial: TrayState = { items: [], open: false, flight: null };
let state = initial;
let focusTarget: HTMLElement | null = null;
export function dismissTray() {
  closeTray();
  if (focusTarget?.isConnected) focusTarget.focus({preventScroll:true});
  focusTarget=null;
}
let loaded = false;
const listeners = new Set<() => void>();

function emit(next: Partial<TrayState>, persist = false) {
  state = { ...state, ...next };
  if (persist) {
    try { localStorage.setItem(storageKey, JSON.stringify(state.items)); } catch { /* The tray works without storage too. */ }
  }
  listeners.forEach(listener => listener());
}

function restoredImage(value: unknown) {
  if (typeof value !== "string" || /[\\\x00-\x1f]/.test(value)) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : value;
  } catch { return null; }
}

export function trayItems(stored: unknown): TrayItem[] {
  if (!Array.isArray(stored)) return [];
  const items = new Map<string, TrayItem>();
  for (const row of stored) {
    if (!isSavedTarget(row)) continue;
    const { id, kind, title, href } = row;
    const key = kind + ":" + id;
    if (!("key" in row) || row.key !== key || items.has(key)) continue;
    const image = "image" in row ? restoredImage(row.image) : null;
    items.set(key, { id, kind, title, href, key, image });
    if (items.size === TRAY_MAX) break;
  }
  return [...items.values()];
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
    state = { ...state, items: trayItems(stored) };
  } catch { /* Ignore invalid stored entries. */ }
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useFavoriteTray() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

/** The picture the item flies from: the card's photo when it is on screen, else the clicked button */
function originRect(target: EventTarget | null | undefined) {
  if (!(target instanceof Element)) return null;
  const photo = target.closest("article")?.querySelector("img");
  const visible = (rect: DOMRect) => rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  const photoRect = photo?.getBoundingClientRect();
  const rect = photoRect && visible(photoRect) && photoRect.width < window.innerWidth * 0.7 ? photoRect : target.getBoundingClientRect();
  return visible(rect) ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
}

/** A new favorite: the item goes first, the earlier ones move one step to the right */
export function pushToTray(kind: FavoriteKind, id: number | string, preview: FavoritePreview, origin?: EventTarget | null) {
  load();
  focusTarget=origin instanceof HTMLElement ? origin : null;
  const key = `${kind}:${id}`;
  const item: TrayItem = { kind, id, key, title: preview.title, image: preview.image || null, href: preview.href };
  if (!isSavedTarget(item)) return;
  emit({
    items: [item, ...state.items.filter(entry => entry.key !== key)].slice(0, TRAY_MAX),
    open: true,
    flight: { key, from: originRect(origin), at: Date.now() },
  }, true);
}

/** The favorite was taken back (or the request failed) */
export function dropFromTray(kind: FavoriteKind, id: number | string) {
  const key = `${kind}:${id}`;
  if (!state.items.some(entry => entry.key === key)) return;
  emit({ items: state.items.filter(entry => entry.key !== key) }, true);
}

export function closeTray() {
  emit({ open: false, flight: null });
}

export function clearTray() {
  emit({ items: [], open: false, flight: null }, true);
}
