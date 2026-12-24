"use client";
import { useEffect } from "react";
import { useSession } from "@/features/auth/session";
import { rememberCategory } from "./followed-recommendations";

/** Tells the home feed (tab "Tövsiyə edilənlər") that this ad was viewed. Renders nothing. */
export function FeedViewTracker({ productId, categoryId }: { productId: number; categoryId?: string }) {
  const { customer, loading } = useSession();
  const customerId = customer?.id;
  useEffect(() => {
    if (loading) return;
    let timer: number | undefined;
    function schedule() {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(record, 2000);
    }
    function record() {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", schedule);
      rememberCategory(productId, categoryId, customerId);
      void fetch("/api/feed-view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: productId }), keepalive: true }).catch(() => undefined);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      document.removeEventListener("visibilitychange", schedule);
      window.clearTimeout(timer);
    };
  }, [productId, categoryId, loading, customerId]);
  return null;
}
