"use client";
import { Fragment, type ReactNode } from "react";
import { ListingCard } from "@/features/listings/listing-card";
import type { Listing } from "@/features/listings/data";
import { PlacementBanner } from "./banner-slot";
import type { BannerPlacementKey } from "./types";
import { useBannerPlacements } from "./use-banners";

type Props = {
  items: Listing[];
  previewIds?: string[];
  /** Feed placement of the panel: its "after every N announcements" decides where the banners go */
  placement: BannerPlacementKey;
  gridClassName?: string;
  label?: string;
  /** Optional full-width content in the first grid. It does not count towards banner frequency. */
  firstGridInset?: ReactNode;
  /** Shown once (after `fallbackAfter` ads) while the placement has no banner in the panel */
  fallback?: ReactNode;
  fallbackAfter?: number;
};

/**
 * A grid of ads with a banner of the placement after every N ads (N from the panel). The banners of the placement
 * come in a random order and the slots take them one after another, so 3 banners rotate randomly through the feed.
 * A list shorter than N still gets one banner after it.
 */
export function ListingsWithBanners({ items, previewIds, placement, gridClassName = "listing-grid", label, firstGridInset, fallback, fallbackAfter = 25 }: Props) {
  const loaded = useBannerPlacements([placement])?.[placement];
  const every = loaded ? loaded.everyN || fallbackAfter : fallbackAfter;
  const grid = (list: Listing[], index: number) => <section className={gridClassName} aria-label={index ? `${label || "Elanlar"} (davamı)` : label || "Elanlar"}>
    {index === 0 && firstGridInset}
    {/* The home page puts the premium ads first, every other list boxes them and writes "Premium" under them */}
    {list.map((item) => <ListingCard key={item.id} listing={item} premiumBox={placement !== "home_feed"}
      preview={previewIds?.includes(item.id) ? {} : undefined} />)}
  </section>;

  if (!loaded) {
    if (!fallback) return grid(items, 0);
    return <>{grid(items.slice(0, fallbackAfter), 0)}{fallback}{items.length > fallbackAfter && grid(items.slice(fallbackAfter), 1)}</>;
  }

  const chunks: Listing[][] = [];
  for (let start = 0; start < items.length; start += every) chunks.push(items.slice(start, start + every));
  if (!chunks.length) return grid([], 0);

  return <>{chunks.map((chunk, index) => <Fragment key={index}>
    {grid(chunk, index)}
    {(chunk.length === every || chunks.length === 1) && <PlacementBanner placement={loaded} offset={index} variant="wide"/>}
  </Fragment>)}</>;
}
