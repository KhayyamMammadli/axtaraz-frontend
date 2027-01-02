"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "@/features/auth/session";
import type { Listing } from "./data";
import { addView, readViews, viewedLifetime, writeViews, type ViewedListings } from "./viewed-listings";

const empty: ViewedListings = new Map();
const serverSnapshot = () => empty;
const listeners = new Set<() => void>();
let key = "";
let snapshot = empty;
let expiry: number | undefined;

function publish(views: ViewedListings) {
  snapshot = views;
  window.clearTimeout(expiry);
  let next = Infinity;
  for (const entry of views.values()) next = Math.min(next, entry.at + viewedLifetime);
  if (Number.isFinite(next)) expiry = window.setTimeout(refresh, Math.min(2147483647, Math.max(1, next - Date.now())));
  listeners.forEach(listener => listener());
}

function refresh() {
  if (!key) return;
  let raw: string | null;
  try { raw = localStorage.getItem(key); }
  catch { raw = writeViews(snapshot); }
  const views = readViews(raw, Date.now());
  const clean = writeViews(views);
  if (raw && raw !== clean) {
    try {
      if (views.size) localStorage.setItem(key, clean);
      else localStorage.removeItem(key);
    } catch { /* Browsers may restrict storage. */ }
  }
  if (clean !== writeViews(snapshot) || expiry === undefined) publish(views);
}

function sync(event: StorageEvent) {
  if (!event.key || event.key === key) refresh();
}

function subscribe(listener: () => void) {
  if (!listeners.size) {
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener("storage", sync);
    window.removeEventListener("pageshow", refresh);
    document.removeEventListener("visibilitychange", refresh);
    window.clearTimeout(expiry);
    expiry = undefined;
  };
}

export function useViewedListings(opened?: Listing) {
  const session = useSession();
  const scope = session.loading || session.error ? "" : "axtar.viewed.v1." + (session.customer?.id ?? "guest");
  const views = useSyncExternalStore(subscribe, () => key === scope ? snapshot : empty, serverSnapshot);
  const id = opened?.id, priceAmount = opened?.priceAmount;
  useEffect(() => {
    if (scope !== key) {
      key = scope;
      publish(empty);
      refresh();
    }
    if (!scope || !id) return;
    const mark = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", mark);
      refresh();
      const next = addView(snapshot, { id, priceAmount }, Date.now());
      if (next === snapshot) return;
      try { localStorage.setItem(scope, writeViews(next)); } catch { /* The in-memory badge still works. */ }
      publish(next);
    };
    document.addEventListener("visibilitychange", mark);
    mark();
    return () => document.removeEventListener("visibilitychange", mark);
  }, [scope, id, priceAmount]);
  return views;
}
