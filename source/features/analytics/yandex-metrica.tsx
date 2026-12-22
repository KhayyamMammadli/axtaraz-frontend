"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { METRICA_COUNTER_ID, isMetricaHost } from "./metrica-host";

type Ym = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global { interface Window { ym?: Ym } }

let lastUrl: string | null = null;

/** The official queue: calls made before tag.js arrives are kept in ym.a and sent by it */
function startCounter() {
  if (window.ym) return;
  const queue: Ym = (...args) => { (queue.a ??= []).push(args); };
  queue.l = Date.now();
  window.ym = queue;
  // The options of the code given by Metrica. init itself counts the first page
  window.ym(METRICA_COUNTER_ID, "init", {
    ssr: true, webvisor: true, clickmap: true, ecommerce: "dataLayer", referrer: document.referrer, url: window.location.href,
    accurateTrackBounce: true, trackLinks: true,
  });

  const load = () => window.setTimeout(() => {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://mc.yandex.ru/metrika/tag.js?id=${METRICA_COUNTER_ID}`;
    document.head.appendChild(script);
  }, 1000);
  // After the page itself has loaded, so the counter does not slow it down
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load, { once: true });
}

/** Yandex Metrica of axtar.az: one page view per page (filter and query changes of the same page are not counted again) */
export function YandexMetrica() {
  const pathname = usePathname();

  useEffect(() => {
    if (!isMetricaHost(window.location.hostname)) return;
    const url = window.location.href;
    const previous = lastUrl;
    if (previous && new URL(previous).pathname === window.location.pathname) return;
    lastUrl = url;
    if (!previous) { startCounter(); return; }
    // The site changes pages without a reload: every next page is sent by hand
    // Next writes the new <title> a little after the page changes
    window.setTimeout(() => {
      const title = window.location.href === url ? document.title : undefined;
      window.ym?.(METRICA_COUNTER_ID, "hit", url, { referer: previous, title });
    }, 500);
  }, [pathname]);

  return null;
}
