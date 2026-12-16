"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./route-progress.module.css";

/**
 * Thin top loading line (3px, left -> right).
 * - First load: rendered in the server HTML already running, finished on window "load".
 * - Route change: started by a click on an internal link or by back/forward,
 *   finished when Next commits the new url (history.pushState/replaceState or a new pathname).
 */
const TRICKLE_MS = 220;
const SAFETY_MS = 12000;

function routeKey(url: URL) {
  return url.pathname + url.search;
}

export function RouteProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(12);
  const [visible, setVisible] = useState(true);
  const loading = useRef(true);
  const startKey = useRef<string | null>(null);
  const trickleTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);
  const showTimer = useRef<number | undefined>(undefined);
  const safetyTimer = useRef<number | undefined>(undefined);

  const clearTimers = () => {
    window.clearInterval(trickleTimer.current);
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(showTimer.current);
    window.clearTimeout(safetyTimer.current);
  };

  const finish = useCallback(() => {
    if (!loading.current) return;
    loading.current = false;
    startKey.current = null;
    clearTimers();
    setProgress(100);
    hideTimer.current = window.setTimeout(() => {
      setVisible(false);
      hideTimer.current = window.setTimeout(() => setProgress(0), 260);
    }, 220);
  }, []);

  const trickle = useCallback(() => {
    window.clearInterval(trickleTimer.current);
    trickleTimer.current = window.setInterval(() => {
      setProgress(value => (value >= 92 ? value : value + Math.max(0.6, (92 - value) * 0.09)));
    }, TRICKLE_MS);
    window.clearTimeout(safetyTimer.current);
    safetyTimer.current = window.setTimeout(finish, SAFETY_MS);
  }, [finish]);

  const start = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    startKey.current = routeKey(new URL(window.location.href));
    clearTimers();
    setProgress(8);
    showTimer.current = window.setTimeout(() => setVisible(true), 160);
    trickle();
  }, [trickle]);

  // First page load: the bar is already in the server HTML, finish it once the page has loaded
  useEffect(() => {
    trickle();
    if (document.readyState === "complete") {
      const id = window.setTimeout(finish, 120);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("load", finish, { once: true });
    return () => window.removeEventListener("load", finish);
  }, [trickle, finish]);

  // Route changes
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || anchor.hasAttribute("download")) return;
      const target = anchor.getAttribute("target");
      if (target && target !== "_self") return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) return;
      let next: URL;
      try { next = new URL(anchor.href, window.location.href); } catch { return; }
      if (next.origin !== window.location.origin) return;
      if (routeKey(next) === routeKey(new URL(window.location.href))) return;
      start();
    };

    const original = { push: window.history.pushState, replace: window.history.replaceState };
    let active = true;
    const onUrlCommitted = () => {
      // Next can write history during a React insertion effect. Finish after that commit.
      queueMicrotask(() => {
        if (active && loading.current && startKey.current !== null && routeKey(new URL(window.location.href)) !== startKey.current) finish();
      });
    };
    window.history.pushState = function (...args: Parameters<History["pushState"]>) {
      original.push.apply(this, args);
      onUrlCommitted();
    };
    window.history.replaceState = function (...args: Parameters<History["replaceState"]>) {
      original.replace.apply(this, args);
      onUrlCommitted();
    };

    let popTimer: number | undefined;
    const onPopState = () => {
      start();
      // back/forward is mostly served from the router cache: finish shortly even when only the query changed
      window.clearTimeout(popTimer);
      popTimer = window.setTimeout(finish, 450);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      active = false;
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.history.pushState = original.push;
      window.history.replaceState = original.replace;
      window.clearTimeout(popTimer);
    };
  }, [start, finish]);

  // A new pathname is rendered: the navigation is done
  useEffect(() => {
    if (startKey.current !== null) finish();
  }, [pathname, finish]);

  useEffect(() => clearTimers, []);

  return (
    <div className={styles.track} data-visible={visible} aria-hidden="true">
      <div className={styles.bar} style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}
