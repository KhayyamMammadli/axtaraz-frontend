"use client";

import { useFavorite } from "@/features/favorites/favorites-store";
import type { Ownership } from "./api";

export function useBusinessFollow(business: Ownership, image?: string | null) {
  const href = "/ownerships/" + business.id;
  const favorite = useFavorite("ownerships", business.id, { title: business.title, image, href });
  return { ...favorite, href };
}
