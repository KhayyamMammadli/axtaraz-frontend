"use client";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { ListingCard } from "@/features/listings/listing-card";
import type { Listing } from "@/features/listings/data";
import { PlacementBanner } from "./banner-slot";
import type { BannerPlacementKey } from "./types";
import { useBannerPlacements } from "./use-banners";

type Props = {
  items: Listing[];
  previewIds?: string[];
  dividerAt?: number;
  /** Feed placement of the panel: its "after every N announcements" decides where the banners go */
  placement: BannerPlacementKey;
  gridClassName?: string;
  label?: string;
  /** Shown once (after `fallbackAfter` ads) while the placement has no banner in the panel */
  fallback?: ReactNode;
  fallbackAfter?: number;
  /** How many first ads are in the first screen: their photos load at once with high priority (LCP) */
  priorityCount?: number;
};

/**
 * A grid of ads with a banner of the placement after every N ads (N from the panel). The banners of the placement
 * come in a random order and the slots take them one after another, so 3 banners rotate randomly through the feed.
 * A list shorter than N still gets one banner after it.
 */
export function ListingsWithBanners({ items, previewIds, dividerAt, placement, gridClassName = "listing-grid", label, fallback, fallbackAfter = 25, priorityCount = 0 }: Props) {
  const loaded = useBannerPlacements([placement])?.[placement];
  const firstGrid = useRef<HTMLElement>(null);
  const [columns, setColumns] = useState(1);
  useEffect(() => {
    const element = firstGrid.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const tracks = getComputedStyle(element).gridTemplateColumns;
      setColumns(tracks.split(" ").filter(track => track.endsWith("px")).length || 1);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [!!loaded]);
  const requested = Math.max(1, loaded?.everyN || fallbackAfter);
  const every = Math.ceil(requested / columns) * columns;
  const grid = (list: Listing[], index: number) => <section ref={index === 0 ? firstGrid : undefined} className={gridClassName} aria-label={index ? `${label || "Elanlar"} (davamı)` : label || "Elanlar"}>
    {/* The home page puts the premium ads first, every other list boxes them and writes "Premium" under them */}
    {list.map((item, offset) => <Fragment key={item.id}>
      {dividerAt === index * every + offset && <h3 style={{ gridColumn: "1 / -1", margin: 0 }}>Son elanlar</h3>}
      <ListingCard priority={index === 0 && offset < priorityCount} listing={item} premiumBox={placement !== "home_feed"}
      preview={previewIds?.includes(item.id) ? {} : undefined} /></Fragment>)}
  </section>;

  if (!loaded) {
    if (!fallback) return grid(items, 0);
    return <>{grid(items.slice(0, every), 0)}{fallback}{items.length > every && grid(items.slice(every), 1)}</>;
  }

  const chunks: Listing[][] = [];
  for (let start = 0; start < items.length; start += every) chunks.push(items.slice(start, start + every));
  if (!chunks.length) return grid([], 0);

  return <>{chunks.map((chunk, index) => <Fragment key={index}>
    {grid(chunk, index)}
    {(chunk.length === every || chunks.length === 1) && <PlacementBanner placement={loaded} offset={index} variant="wide"/>}
  </Fragment>)}</>;
}
