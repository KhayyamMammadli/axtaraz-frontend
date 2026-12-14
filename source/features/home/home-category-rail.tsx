"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { openCatalogEvent } from "@/components/catalog-panel-data";
import styles from "./home-page.module.css";

export function HomeCategoryRail({ children }: { children: ReactNode }) {
  const id = useId();
  const track = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    function syncScroll() {
      if (!row) return;
      const left = row.scrollLeft > 2;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
      setEdges(previous => previous.left === left && previous.right === right ? previous : { left, right });
    }
    const observer = new ResizeObserver(syncScroll);
    observer.observe(row);
    row.addEventListener("scroll", syncScroll, { passive: true });
    syncScroll();
    return () => { observer.disconnect(); row.removeEventListener("scroll", syncScroll); };
  }, []);

  function move(direction: -1 | 1) {
    const row = track.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.82, behavior: reducedMotion ? "instant" : "smooth" });
  }

  return <div className={styles.categoryRail}>
    <div className={styles.categoryViewport} data-more-before={edges.left || undefined} data-more-after={edges.right || undefined}>
      <nav id={id} ref={track} className={styles.categories} aria-label="Əsas kateqoriyalar">{children}</nav>
    </div>
    <div className={styles.categoryControls}>
      {(edges.left || edges.right) && <>
        <button type="button" aria-label="Əvvəlki kateqoriyalar" aria-controls={id}
          disabled={!edges.left} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true"/></button>
        <button type="button" aria-label="Sonrakı kateqoriyalar" aria-controls={id}
          disabled={!edges.right} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true"/></button>
      </>}
      <button type="button" className={styles.allCategories} aria-label="Bütün kateqoriyaları aç"
        onClick={() => window.dispatchEvent(new Event(openCatalogEvent))}>Hamısı</button>
    </div>
  </div>;
}
