"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { loadCatalog } from "@/components/catalog-panel-data";
import styles from "./home-page.module.css";
import { homeCategories, type HomeCategory } from "./home-categories";
import { categoryHref } from "@/features/listings/catalog-tree";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
const desktopShortcutCount = 8;

// The first row is the first screen: its pictures load at once (the largest paint of the page on phones)
function categoryShortcut({ id, title, image }: HomeCategory, priority: boolean) {
  const Icon = getCatalogCategoryIcon(id);
  return (
    <Link key={id} href={categoryHref(id)} prefetch={false} className={styles.category} title={title}>
      <span className={styles.icon} aria-hidden="true">
        <CatalogPhotoIcon categoryId={id} src={image} priority={priority} size={59} fallback={<Icon size={28} strokeWidth={1.7} />} />
      </span>
      <span className={styles.categoryLabel}>{title}</span>
    </Link>
  );
}

/** initial: the root categories rendered on the server (with their API images), refreshed by the catalog of the header */
export function HomeCategoryShortcuts({ initial }: { initial?: HomeCategory[] }) {
  const [categories, setCategories] = useState(() => initial?.length ? initial : homeCategories([]));
  const section = useRef<HTMLElement>(null);
  const disclosure = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadCatalog().then(tree => {
      if (mounted && tree.length) setCategories(homeCategories(tree));
    }).catch(() => { /* Navigation is available even when the catalog is offline. */ });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const mobile = matchMedia("(max-width: 640px)");
    function close() {
      setExpanded(false);
    }
    function outside(event: MouseEvent) {
      if (!section.current?.contains(event.target as Node)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !expanded) return;
      if (section.current?.contains(document.activeElement)) disclosure.current?.focus({ preventScroll: true });
      close();
    }
    document.addEventListener("click", outside);
    document.addEventListener("keydown", escape);
    mobile.addEventListener("change", close);
    return () => {
      document.removeEventListener("click", outside);
      document.removeEventListener("keydown", escape);
      mobile.removeEventListener("change", close);
    };
  }, [expanded]);

  function toggle() {
    const element = section.current;
    if (expanded && element && element.getBoundingClientRect().top < 0) {
      element.scrollIntoView({ block: "start", behavior: "instant" });
    }
    setExpanded(value => !value);
  }

  return <section className={styles.categorySection} ref={section} data-expanded={expanded}>
    <h2 id="home-category-title" className="sr-only">Kateqoriyalar</h2>
    {categories.length > desktopShortcutCount && <button
      type="button" ref={disclosure} className={styles.allCategories}
      aria-controls="home-category-shortcuts" aria-expanded={expanded}
      aria-label={expanded ? "Kateqoriyaları yığ" : "Bütün kateqoriyaları göstər"}
      onClick={toggle}
    >
      <ChevronDown size={18} aria-hidden="true" />
    </button>}
    <nav id="home-category-shortcuts" className={styles.categories} aria-labelledby="home-category-title">
      {categories.slice(0, desktopShortcutCount).map(category => categoryShortcut(category, true))}
      <div className={styles.extraCategories}>{categories.slice(desktopShortcutCount).map(category => categoryShortcut(category, false))}</div>
    </nav>
  </section>;
}
