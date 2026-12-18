"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./hybrid-list.module.css";

type Options = {
  scope: string;
  available: number;
  total: number;
  nextPage?: number;
  enabled?: boolean;
  noun?: string;
  manualSize?: number;
  loadMore?: () => void;
  loading?: boolean;
  error?: string;
};

export function useHybridList({
  scope, available, total, nextPage, enabled = true, noun = "elan", manualSize,
  loadMore, loading, error,
}: Options) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [size, setSize] = useState(0);
  const [windowState, setWindow] = useState({ scope, step: 1 });
  const footer = useRef<HTMLDivElement>(null);
  const requested = useRef<string | null>(null);
  const step = scope === windowState.scope ? windowState.step : 1;
  const batch = manualSize || size || 25;
  const limit = Math.min(step * batch, available);
  const more = available > limit || !!nextPage;
  const busy = pending || loading;
  const needsPage = !!nextPage && available < step * batch;

  useLayoutEffect(() => {
    const viewport = matchMedia("(max-width: 767px)");
    const resize = () => setSize(viewport.matches ? 12 : 25);
    resize();
    viewport.addEventListener("change", resize);
    return () => viewport.removeEventListener("change", resize);
  }, []);

  useLayoutEffect(() => {
    requested.current = null;
    if (!enabled) return;
    const saved = history.state?.axtarList;
    const restore = saved?.scope === scope && Date.now() - saved.at < 600000;
    setWindow({ scope, step: restore ? saved.step : 1 });
    if (!restore) return;
    const frame = requestAnimationFrame(() => window.scrollTo({ top: saved.top, behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [scope, enabled]);

  useEffect(() => {
    if (!enabled) return;
    function remember(event: MouseEvent) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      history.replaceState({ ...history.state, axtarList: { scope, step, top: window.scrollY, at: Date.now() } }, "");
    }
    // The card click handler selects same-tab navigation on touch devices.
    document.addEventListener("click", remember);
    return () => document.removeEventListener("click", remember);
  }, [enabled, scope, step]);

  // Rendering a batch and fetching an API page are independent operations.
  function fetchMore() {
    if (!nextPage || busy) return;
    requested.current = scope + ":" + nextPage;
    if (loadMore) return loadMore();
    const url = new URL(location.href);
    url.searchParams.set("page", String(nextPage));
    startTransition(() => router.replace(url.pathname + url.search, { scroll: false }));
  }

  useEffect(() => {
    if (!enabled || !size || busy || error || !needsPage || requested.current === scope + ":" + nextPage) return;
    fetchMore();
  });

  function advance() {
    setWindow({ scope, step: step + 1 });
  }

  useEffect(() => {
    const node = footer.current;
    if (!node || !size || !enabled || busy || error || !more || needsPage || manualSize || step % 2 === 0 || !window.IntersectionObserver) return;
    let active = true;
    const observer = new IntersectionObserver(entries => {
      if (active && entries.some(entry => entry.isIntersecting)) {
        active = false;
        advance();
      }
    }, { rootMargin: "0px 0px 220px" });
    observer.observe(node);
    return () => { active = false; observer.disconnect(); };
  }, [size, enabled, busy, error, more, needsPage, manualSize, step, scope]);

  const controls = enabled && (more || limit > batch || busy) ? (
    <div ref={footer} className={styles.footer} data-hybrid={noun} aria-busy={!!busy}>
      <span role="status">{busy ? "Yüklənir…" : `${limit} / ${nextPage ? Math.max(total, available) : available} ${noun} göstərilir`}</span>
      {more && !busy && !error && <button type="button" onClick={needsPage ? fetchMore : advance}>
        Daha çox göstər <ChevronDown size={16} aria-hidden="true" />
      </button>}
    </div>
  ) : null;
  return { limit, controls };
}
