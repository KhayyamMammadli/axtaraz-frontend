"use client";

import { ArrowUpRight, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { OPEN_CATALOG_EVENT } from "@/components/catalog-panel-data";
import styles from "./home-page.module.css";

const desktopCategories = "(min-width: 641px)";

export function HomeCategoryShortcuts({ featured, remaining }: { featured: ReactNode; remaining: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const section = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const desktop = window.matchMedia(desktopCategories);
    const closeOutside = (event: PointerEvent) => {
      if (!section.current?.contains(event.target as Node)) setExpanded(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setExpanded(false);
      if (section.current?.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
    };
    const closeOnMobile = () => {
      if (!desktop.matches) setExpanded(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    desktop.addEventListener("change", closeOnMobile);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
      desktop.removeEventListener("change", closeOnMobile);
    };
  }, [expanded]);

  return (
    <section className={styles.categorySection} ref={section}>
      <div className={styles.categoryHeading}>
        <h2 id="home-category-title">Kateqoriyalar</h2>
        <button type="button" className={`${styles.allCategories} ${styles.catalogAction}`}
          onClick={() => window.dispatchEvent(new Event(OPEN_CATALOG_EVENT))}>
          Hamısı <ArrowUpRight size={14} aria-hidden="true" />
        </button>
        {remaining && <button type="button" ref={toggle} className={`${styles.allCategories} ${styles.expandAction}`}
          aria-controls="home-category-shortcuts" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? <>Yığışdır <ChevronUp size={15} aria-hidden="true" /></> : <>Hamısı <ArrowUpRight size={14} aria-hidden="true" /></>}
        </button>}
      </div>
      <nav id="home-category-shortcuts" className={styles.categories} aria-labelledby="home-category-title">
        {featured}
        {expanded && remaining}
      </nav>
    </section>
  );
}
