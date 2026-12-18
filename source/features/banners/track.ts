"use client";

import { isLinkActivation } from "../link-activation";
import type { Banner } from "./types";

/* Counters of the banners (panel: Banner stats). Views are collected for a moment and sent together. */

let queue: number[] = [];
let timer: number | undefined;

function flush() {
  timer = undefined;
  const ids = queue;
  queue = [];
  if (!ids.length) return;
  void fetch("/api/banners/views", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }), keepalive: true }).catch(() => undefined);
}

/** The banner entered the screen of the visitor */
export function trackBannerView(id: number) {
  queue.push(id);
  if (queue.length >= 30) {
    window.clearTimeout(timer);
    flush();
    return;
  }
  timer ??= window.setTimeout(flush, 800);
}

/** The visitor clicked the banner; the page may be leaving, so the request must outlive it */
export function trackBannerClick(id: number) {
  void fetch(`/api/banners/${id}/click`, { method: "POST", keepalive: true }).catch(() => undefined);
}

export function trackBannerLink(banner: Banner, event: Parameters<typeof isLinkActivation>[0]) {
  if (banner.viewType !== "iframe" && banner.link && isLinkActivation(event)) trackBannerClick(banner.id);
}
