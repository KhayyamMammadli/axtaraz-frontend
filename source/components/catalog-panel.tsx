"use client";

import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getCatalogCategoryIcon } from "./catalog-category-icons";

type CatalogCategory = { id: number; title: string; count: number; children: CatalogCategory[] };
const catalogIcons: Record<number, string> = {
  1: "🚗", 2: "📺", 3: "🏡", 4: "🛠️", 5: "📱", 6: "👜", 7: "💻", 8: "🪴", 9: "🧺", 10: "🧱", 11: "🦴", 12: "🛒", 13: "⚙️", 14: "🔩",
  15: "👕", 16: "💄", 17: "🎨", 18: "💼", 19: "🏷️", 20: "🔍", 21: "🧸", 22: "🐾", 23: "🏢", 24: "🏥", 25: "💍", 26: "🍽️", 27: "🧃", 28: "⚽",
};
/** Loaded once per page and kept in memory: opening the catalog again does not request it again (the route itself is cached for 5 minutes). */
let catalogRequest: Promise<CatalogCategory[]> | null = null;
function loadCatalog(): Promise<CatalogCategory[]> {
  catalogRequest ??= fetch("/api/catalog").then(async response => {
    const payload = await response.json();
    if (!response.ok || !Array.isArray(payload.data)) throw new Error("Catalog failed");
    return payload.data as CatalogCategory[];
  }).catch(error => { catalogRequest = null; throw error; });
  return catalogRequest;
}

const mobileCatalog = "(max-width: 640px)";
const categoryHref = (id: number) => `/full-search?category=${id}`;

export function CatalogPanel({ id, close }: { id: string; close: () => void }) {
  const [categories, setCategories] = useState<CatalogCategory[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [activePath, setActivePath] = useState<CatalogCategory[]>([]);
  const [mobileDepth, setMobileDepth] = useState(0);
  const rootLinks = useRef<Record<number, HTMLAnchorElement | null>>({});
  const backButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let mounted = true;
    loadCatalog().then(data => {
      if (mounted) setCategories(data);
    }).catch(() => {
      if (mounted) setFailed(true);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (mobileDepth > 0) backButton.current?.focus({ preventScroll: true });
  }, [mobileDepth]);

  if (!categories?.length) {
    return (
      <div id={id} className="catalog-panel" aria-label="Kataloq" aria-busy={!failed && !categories}>
        <div className="catalog-status" role="status">
          {failed ? "Kateqoriyalar yüklənmədi." : categories ? "Kateqoriya tapılmadı." : "Yüklənir…"}
        </div>
      </div>
    );
  }

  const hasNestedCategories = activePath[0]?.children.some(child => child.children.length > 0);
  const mobileCategory = activePath[mobileDepth - 1];

  function previewCategory(category: CatalogCategory, depth: number) {
    if (window.matchMedia(mobileCatalog).matches) return;
    setActivePath(current => {
      if (current[depth]?.id === category.id) return current;
      return [...current.slice(0, depth), category];
    });
  }

  function openCategory(event: MouseEvent<HTMLAnchorElement>, category: CatalogCategory, depth: number) {
    if (category.children.length > 0 && window.matchMedia(mobileCatalog).matches
      && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      setActivePath([...activePath.slice(0, depth), category]);
      setMobileDepth(depth + 1);
    } else {
      close();
    }
  }

  function goBack() {
    const next = mobileDepth - 1;
    setMobileDepth(next);
    setActivePath(activePath.slice(0, next));
    if (next === 0) {
      const root = rootLinks.current[activePath[0].id];
      requestAnimationFrame(() => root?.focus({ preventScroll: true }));
    }
  }

  return (
    <div id={id} className={`catalog-panel${activePath.length === 0 ? " catalog-awaiting-category" : ""}${mobileDepth > 0 ? " catalog-show-subcategories" : ""}`} aria-label="Kataloq">
      <div className="catalog-sidebar" aria-label="Kateqoriyalar">
        {categories.map(category => (
          <Link key={category.id} ref={element => { rootLinks.current[category.id] = element; }} href={categoryHref(category.id)}
            className={`catalog-category${activePath[0]?.id === category.id ? " is-active" : ""}`}
            onMouseEnter={() => previewCategory(category, 0)} onFocus={() => previewCategory(category, 0)}
            onClick={event => openCategory(event, category, 0)}
            aria-expanded={category.children.length > 0 ? activePath[0]?.id === category.id : undefined}>
            <span className="catalog-category-icon" aria-hidden="true">{catalogIcons[category.id] ?? "🏷️"}</span>
            <span>{category.title} <span className="catalog-count">({category.count})</span></span>
            <ChevronRight className="catalog-mobile-chevron" size={18} aria-hidden="true" />
          </Link>
        ))}
      </div>

      <div className="catalog-subcategories" aria-label="Alt kateqoriyalar">
        <div className="catalog-mobile-heading">
          <button ref={backButton} type="button" onClick={goBack} aria-label={mobileDepth > 1 ? "Əvvəlki kateqoriyaya qayıt" : "Kateqoriyalara qayıt"}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <strong>{mobileCategory?.title}</strong>
        </div>
        <div className={`catalog-levels${hasNestedCategories ? " catalog-levels-nested" : ""}`}>
          {activePath.map((category, depth) => {
            if (depth > 0 && !category.children.length) return null;
            const parentIcon = getCatalogCategoryIcon(category.id);
            return (
              <section key={category.id} className={`catalog-level${depth === mobileDepth - 1 ? " catalog-level-current" : ""}`}
                aria-label={category.title}>
                <div className="catalog-level-heading">
                  <strong>{category.title}</strong>
                  <Link href={categoryHref(category.id)} aria-label={`${category.title} üzrə bütün elanlar`} onClick={close}>Hamısı</Link>
                </div>
                <ul className="catalog-items">
                  {category.children.map(item => {
                    const Icon = getCatalogCategoryIcon(item.id, parentIcon);
                    const hasChildren = item.children.length > 0;
                    return (
                      <li key={item.id}>
                        <Link href={categoryHref(item.id)}
                          className={`catalog-item${hasChildren && activePath[depth + 1]?.id === item.id ? " is-active" : ""}`}
                          aria-expanded={hasChildren ? activePath[depth + 1]?.id === item.id : undefined}
                          onMouseEnter={() => previewCategory(item, depth + 1)}
                          onFocus={() => previewCategory(item, depth + 1)}
                          onClick={event => openCategory(event, item, depth + 1)}>
                          <span className="catalog-item-icon"><Icon size={18} strokeWidth={1.7} aria-hidden="true" /></span>
                          <span className="catalog-item-title">{item.title} <span className="catalog-count">({item.count})</span></span>
                          {hasChildren && <ChevronRight className="catalog-item-arrow" size={16} aria-hidden="true" />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
