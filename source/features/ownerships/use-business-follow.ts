"use client";

import { useSyncExternalStore } from "react";
import { useFavorite } from "@/features/favorites/favorites-store";
import { useSession } from "@/features/auth/session";
import type { Ownership } from "./api";

const change = "axtar:local-follow";
function subscribe(listener: () => void) {
  window.addEventListener(change, listener);
  return () => window.removeEventListener(change, listener);
}
const inactive = () => false;
const idle = () => () => {};

export function useBusinessFollow(business: Ownership, image?: string | null) {
  const { customer, loading } = useSession();
  const local = business.id < 0 && business.localProfile;
  const href = "/ownerships/" + (local ? local.slug : business.id);
  const favorite = useFavorite("ownerships", business.id, { title: business.title, image, href });
  const key = local ? change + ":" + local.slug + ":" + (customer?.id ?? "guest") : "";
  const saved = useSyncExternalStore(local ? subscribe : idle, local ? () => {
    try { return sessionStorage.getItem(key) === "1"; } catch { return false; }
  } : inactive, inactive);
  if (!local) return { ...favorite, href };
  return {
    href, saved, busy: loading,
    toggle() {
      try {
        if (saved) sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, "1");
        window.dispatchEvent(new Event(change));
      } catch { /* Keep the button unselected if the browser has disabled storage. */ }
    },
  };
}
