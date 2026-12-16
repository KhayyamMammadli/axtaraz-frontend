"use client";
import { useState } from "react";
import { BannerView } from "./banner-view";
import type { BannerPlacement, BannerPlacementKey } from "./types";
import { useBannerPlacements, useRotation } from "./use-banners";

/** A banner of an already loaded placement; `offset` gives neighbour slots different banners */
export function PlacementBanner({ placement, offset = 0, variant }: { placement: BannerPlacement | undefined; offset?: number; variant?: "wide" | "side" | "inner" }) {
  const [paused, setPaused] = useState(false);
  const index = useRotation(placement, offset, paused);
  const banner = placement?.banners[index];
  /* key: a rotated banner is a new view */
  return banner ? <BannerView key={banner.id} banner={banner} variant={variant} setPaused={setPaused}/> : null;
}

/** A single place of a page that shows one banner of the placement (nothing while there is none) */
export function BannerSlot({ placement, variant = "inner" }: { placement: BannerPlacementKey; variant?: "wide" | "side" | "inner" }) {
  const placements = useBannerPlacements([placement]);
  return <PlacementBanner placement={placements?.[placement]} variant={variant}/>;
}
