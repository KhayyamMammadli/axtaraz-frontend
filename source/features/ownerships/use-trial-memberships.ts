"use client";

import { useMemo, useSyncExternalStore } from "react";
import { accountSignal } from "../auth/account-scope";
import { useSession } from "../auth/session";
import { readMemberships, type TrialMembership } from "./trial-membership";

const changed = "axtar:trial-membership";
const unavailable = "Sınaq məlumatlarını saxlamaq olmur. Brauzerin yaddaş icazəsini yoxlayın.";
const serverValue = () => undefined;
function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}

export function useTrialMemberships() {
  const { customer, loading } = useSession();
  const session = accountSignal();
  const key = "axtar:trial-business:v1:" + (customer ? "customer:" + customer.id : "guest");
  const raw = useSyncExternalStore(subscribe, () => {
    if (loading) return;
    try { return localStorage.getItem(key); } catch { return false; }
  }, serverValue);
  const rows = useMemo(() => {
    if (raw === false) return null;
    try { return readMemberships(raw ?? null); } catch { return null; }
  }, [raw]);

  function save(change: (stored: TrialMembership[]) => TrialMembership[] | undefined, conflict: string) {
    if (session.aborted) return "Hesab dəyişib. Səhifəni yeniləyin.";
    if (loading || !rows) return unavailable;
    try {
      const raw = localStorage.getItem(key);
      let stored: TrialMembership[];
      try { stored = readMemberships(raw, "update"); }
      catch { return "Sınaq məlumatları tam oxunmadı. Əvvəlki məlumatlar saxlanıldı."; }
      const next = change(stored);
      if (!next) return conflict;
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
    } catch { return unavailable; }
  }

  return {
    rows: rows ?? [], ready: raw !== undefined, error: !rows ? unavailable : "", save,
    href: customer ? "/account/businesses" : "/ownerships/create/businesses",
  };
}
