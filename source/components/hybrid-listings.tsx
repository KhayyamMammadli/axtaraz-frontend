"use client";

import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import type { Listing } from "@/features/listings/data";
import { useHybridList } from "./hybrid-list";

export function HybridListings({ items, ...options }: {
  items: Listing[];
  total: number;
  nextPage?: number;
  scope: string;
}) {
  const { limit, controls } = useHybridList({ ...options, available: items.length });
  return <>
    <ListingsWithBanners items={items.slice(0, limit)} placement="list_feed" />
    {controls}
  </>;
}
