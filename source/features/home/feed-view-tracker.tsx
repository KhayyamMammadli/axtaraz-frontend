"use client";
import { useEffect } from "react";

/** Tells the home feed (tab "Tövsiyə edilənlər") that this ad was viewed. Renders nothing. */
export function FeedViewTracker({ productId }: { productId: number }) {
  useEffect(() => {
    void fetch("/api/feed-view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: productId }), keepalive: true }).catch(() => undefined);
  }, [productId]);
  return null;
}
