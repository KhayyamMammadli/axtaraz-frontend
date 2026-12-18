"use client";

import type { CategoryPreview } from "@/features/search/category-preview";
import { useEffect, useSyncExternalStore } from "react";

export type CategoryBack = { href: string; label: string };
type CategoryScope = { id: number; title: string; back: CategoryBack; preview?: CategoryPreview };
const listeners = new Set<() => void>();
let scope: CategoryScope | null = null;

function setScope(value: CategoryScope | null) {
  scope = value;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useListingCategoryScope() {
  return useSyncExternalStore(subscribe, () => scope, () => null);
}

// Share the result page's server-resolved category with the persistent site header.
export function ListingCategoryScope({ id, title, preview, back: { href, label } }: CategoryScope) {
  useEffect(() => {
    const current = { id, title, preview, back: { href, label } };
    setScope(current);
    return () => {
      if (scope === current) setScope(null);
    };
  }, [id, title, href, label, preview]);
  return null;
}
