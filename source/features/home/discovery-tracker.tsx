"use client";

import { useEffect } from "react";
import { discoverySession } from "./discovery-events";

export function DiscoveryTracker({ category }: { category?: string }) {
  useEffect(() => {
    try {
      const events = discoverySession(window.sessionStorage);
      if (category) {
        events.result(Number(category));
        return;
      }
      events.open(Date.now());
      function visit(event: MouseEvent) {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
        if (!link || link.origin !== location.origin) return;
        try {
          if (link.closest("#home-category-shortcuts")) {
            const id = Number(new URL(link.href).searchParams.get("category"));
            if (id > 0) events.select(id);
          } else if (/^\/(?:ownerships|own)\/[^/]+/.test(link.pathname)) events.first("first_business", Date.now());
          else if (/^\/(ad|sample-ad)\//.test(link.pathname)) events.first("first_listing", Date.now());
        } catch { /* Analytics must never interrupt a visit. */ }
      }
      document.addEventListener("click", visit, true);
      return () => document.removeEventListener("click", visit, true);
    } catch { /* Storage can be disabled. */ }
  }, [category]);
  return null;
}
