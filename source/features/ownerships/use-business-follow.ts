"use client";

import { useEffect, useState } from "react";
import { isLocalProfile, type LocalProfile } from "./profile-card-data";
import { useFavorite } from "@/features/favorites/favorites-store";
import type { Ownership } from "./api";
import { businessPath, businessPublicHref } from "./business-address";

export function useBusinessFollow(business: Ownership, image?: string | null, localProfile?: LocalProfile) {
  const href = businessPublicHref(business);
  const favorite = useFavorite("ownerships", business.id, { title: business.title, image, href: businessPath(business) });
  // A local prototype has no server ID. Never send it to the favorites API.
  const key = isLocalProfile(business, localProfile) ? "axtar.preview.follow." + localProfile : null;
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!key) return;
    const sync = () => {
      try { setSaved(localStorage.getItem(key) === "1"); }
      catch { setSaved(false); }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);

  if (!key) return { ...favorite, href };
  return {
    href: "/ownerships/" + localProfile, saved, busy: false,
    async toggle() {
      try {
        if (saved) localStorage.removeItem(key);
        else localStorage.setItem(key, "1");
        setSaved(!saved);
        return true;
      } catch { return false; }
    },
  };
}
