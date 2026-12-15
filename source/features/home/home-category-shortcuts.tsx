"use client";

import { ArrowUpRight, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
      <h2 id="home-category-title" className="sr-only">Kateqoriyalar</h2>
      {remaining && <div className={styles.categoryHeading}>
        <button type="button" ref={toggle} className={styles.allCategories}
          aria-controls="home-category-shortcuts" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? <>Yığışdır <ChevronUp size={15} aria-hidden="true" /></> : <>Hamısı <ArrowUpRight size={14} aria-hidden="true" /></>}
        </button>
      </div>}
      <nav id="home-category-shortcuts" className={styles.categories} aria-labelledby="home-category-title">
        {featured}
        {remaining && <div className={styles.extraCategories} data-expanded={expanded}>{remaining}</div>}
      </nav>
    </section>
  );
}
