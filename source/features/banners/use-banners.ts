"use client";
import { useEffect, useState } from "react";
import type { BannerDevice, BannerPlacement, BannerPlacementKey, BannerPlacements } from "./types";

/** Responsive type of the visitor by the width of the window (same breakpoints as the layout of the site) */
export function currentDevice(): BannerDevice {
  const width = window.innerWidth;
  return width <= 640 ? "mobile" : width <= 1024 ? "tablet" : "desktop";
}

/**
 * Banners of the given placements for the visitor's device: asked once when the component appears, so every page
 * load gets a new random order. null until loaded; a placement without banners is not in the result.
 */
export function useBannerPlacements(keys: BannerPlacementKey[], enabled = true): BannerPlacements | null {
  const [placements, setPlacements] = useState<BannerPlacements | null>(null);
  const list = keys.join(",");
  useEffect(() => {
    if (!enabled || !list) return;
    const controller = new AbortController();
    fetch(`/api/banners?device=${currentDevice()}&placements=${list}`, { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => setPlacements(payload?.placements && typeof payload.placements === "object" ? payload.placements : {}))
      .catch(() => undefined);
    return () => controller.abort();
  }, [list, enabled]);
  return placements;
}

/**
 * Which banner of the placement a slot shows: the list is already random, a slot starts at its own offset and,
 * when the placement has a rotation time, moves to the next banner after every period.
 */
export function useRotation(placement: BannerPlacement | undefined, offset = 0): number {
  const [step, setStep] = useState(0);
  const count = placement?.banners.length ?? 0;
  const seconds = placement?.rotateSeconds ?? 0;
  useEffect(() => {
    if (count < 2 || seconds < 1) return;
    const timer = window.setInterval(() => {
      /* A hidden tab does not rotate (and does not count views of banners nobody sees) */
      if (document.visibilityState === "visible") setStep((value) => value + 1);
    }, Math.max(5, seconds) * 1000);
    return () => window.clearInterval(timer);
  }, [count, seconds]);
  return count ? (offset + step) % count : 0;
}
