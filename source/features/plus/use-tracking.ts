"use client";

import { accountSignal } from "../auth/account-scope";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { searchSubscriptionsEnabled } from "./availability";
import { validPrices, validSubscriptions } from "./tracking";

const change = "axtar-tracking-change";
function useRows<T>(name: string | null, validate: (value: unknown) => T[]) {
  const { customer, loading, error } = useSession();
  const session = accountSignal();
  const key = !name || loading || error ? "" : "axtar." + name + ".v1." + (customer?.id ?? "guest");
  const [state, set] = useState<{ key: string; rows: T[]; error?: string }>();
  const read = useCallback(() => validate(JSON.parse(localStorage.getItem(key) ?? "[]")), [key, validate]);
  useEffect(() => {
    if (!key) return;
    function load(event?: Event) {
      if (event instanceof StorageEvent && event.key && event.key !== key) return;
      if (event instanceof CustomEvent && event.detail !== key) return;
      try { set({ key, rows: read() }); }
      catch { set({ key, rows: [], error: "Bu brauzerdə yaddaş əlçatan deyil." }); }
    }
    load();
    window.addEventListener("storage", load);
    window.addEventListener(change, load);
    return () => {
      window.removeEventListener("storage", load);
      window.removeEventListener(change, load);
    };
  }, [key, read]);

  const update = useCallback((edit: (rows: T[]) => T[]) => {
    if (!key || session.aborted) return false;
    try {
      const rows = read();
      const next = edit(rows);
      if (next === rows) return true;
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      window.dispatchEvent(new CustomEvent(change, { detail: key }));
      return true;
    } catch {
      set(prev => ({ key, rows: prev?.key === key ? prev.rows : [], error: "Dəyişikliyi bu brauzerdə saxlamaq mümkün olmadı." }));
      return false;
    }
  }, [key, read, session]);

  const current = state?.key === key ? state : undefined;
  return { rows: current?.rows ?? [], ready: Boolean(current), error: current?.error || error, update };
}

export function useSubscriptions() {
  const saved = useRows(searchSubscriptionsEnabled ? "subscriptions" : null, validSubscriptions);
  const [now, setNow] = useState(0);
  const rows = saved.rows.filter(row => row.expiresAt === undefined || row.expiresAt > now);
  const end = rows.reduce((min, row) => Math.min(min, row.expiresAt ?? Infinity), Infinity);
  useEffect(() => {
    if (!Number.isFinite(end)) return;
    // Browser timers cannot cover a 30-day term in one call.
    function wake() { setNow(Date.now()); }
    const timer = window.setTimeout(wake, Math.min(end - Date.now(), 2_000_000_000));
    document.addEventListener("visibilitychange", wake);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [end, now]);
  return { ...saved, rows };
}
export const usePrices = () => useRows("prices", validPrices);
