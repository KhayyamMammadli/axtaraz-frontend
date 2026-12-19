"use client";

import { CatalogChildren } from "./catalog-children";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { getCatalogCategoryIcon } from "./catalog-category-icons";
import { CatalogPhotoIcon } from "./catalog-photo-icon";
import { CatalogRootIllustration, hasCatalogRootIllustration } from "./catalog-root-illustrations";
import { categoryHref, type CatalogCategory } from "./catalog-panel-data";
import styles from "./catalog-panel-mobile.module.css";

function CatalogLinkStatus() {
  const { pending } = useLinkStatus();
  return pending ? <span className={styles.pending} role="status">Yüklənir…</span> : null;
}

export function MobileCatalog({ categories, close }: { categories: CatalogCategory[]; close: () => void }) {
  const [{ depth, departing }, setNavigation] = useState({ depth: 0, departing: -1 });
  const [path, setPath] = useState<CatalogCategory[]>([]);
  const prefix = useId();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const currentHref = search ? `${pathname}?${search}` : pathname;
  const openedAt = useRef(currentHref);
  const track = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<string | null>(null);
  const rowId = (categoryId: number) => `${prefix}-category-${categoryId}`;
  const backId = (categoryId: number) => `${prefix}-back-${categoryId}`;
  const previewId = (categoryId: number) => `${prefix}-preview-${categoryId}`;

  useEffect(() => {
    if (currentHref !== openedAt.current) close();
  }, [currentHref, close]);

  useLayoutEffect(() => {
    const id = nextFocus.current;
    if (!id) return;
    const target = document.getElementById(id);
    if (target && track.current?.contains(target)) target.focus({ preventScroll: true });
    nextFocus.current = null;
  }, [depth, path]);

  function openCategory(category: CatalogCategory) {
    nextFocus.current = backId(category.id);
    if (path[depth]?.id !== category.id) setPath([...path.slice(0, depth), category]);
    setNavigation({ depth: depth + 1, departing: depth });
  }

  function goBack(category: CatalogCategory) {
    nextFocus.current = rowId(category.id);
    setNavigation({ depth: depth - 1, departing: depth });
  }

  function selectResult(categoryId: number, href = categoryHref(categoryId)) {
    // The same URL has no navigation commit to dismiss the panel.
    if (href === currentHref) close();
  }

  return (
    <div className={styles.track} ref={track}>
      {[null, ...path].map((parent, index) => {
        const items = parent?.children ?? categories;
        const parentIcon = parent ? getCatalogCategoryIcon(parent.id) : undefined;
        const root = index === 0;
        const active = index === depth;
        const motion = active && departing === -1 ? "open"
          : active && departing < depth ? "enter"
          : index === departing ? (departing < depth ? "underlay" : "exit") : undefined;

        return (
          <section key={parent?.id ?? "root"} className={styles.pane} data-root={root || undefined} data-motion={motion}
            aria-label={parent?.title ?? "Əsas kateqoriyalar"} inert={!active}>
            {parent && (
              <div className={styles.heading}>
                <button type="button" id={backId(parent.id)} onClick={() => goBack(parent)}
                  aria-label={index > 1 ? "Əvvəlki kateqoriyaya qayıt" : "Kateqoriyalara qayıt"} className={styles.back}>
                  <ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <h2>{parent.title}</h2>
                <Link href={categoryHref(parent.id)} prefetch={false} onNavigate={() => selectResult(parent.id)}
                  aria-label={`${parent.title} üzrə bütün elanlar`} className={styles.all}>
                  <span>Hamısı</span> <CatalogLinkStatus />
                </Link>
              </div>
            )}
            <CatalogChildren parent={parent} items={items} className={styles.list} renderRow={category => {
                const Icon = getCatalogCategoryIcon(category.iconId ?? category.id, parentIcon);
                const rootIllustrated = root && hasCatalogRootIllustration(category.id);
                const hasChildren = category.children.length > 0;
                const preview = [...new Set(category.children.map(child => child.title.trim())
                  .filter(title => title && title !== "Ümumi" && title !== category.title))].slice(0, 3).join(" · ");
                const label = (
                  <>
                    <span className={styles.icon} aria-hidden="true">
                      <CatalogPhotoIcon categoryId={category.photoKey ?? category.iconId ?? category.id} src={category.photoKey || category.iconId ? undefined : category.image} size={root ? 60 : 50} fallback={
                        rootIllustrated ? <CatalogRootIllustration categoryId={category.id} size={50} /> : <Icon size={root ? 28 : 23} strokeWidth={1.7} />
                      } />
                    </span>
                    <span className={styles.label}>
                      <span className={styles.title}>{category.title} {!category.href && <span className={styles.count}>({category.count})</span>}</span>
                      {preview && <span id={previewId(category.id)} className={styles.preview}>{preview}</span>}
                    </span>
                    {hasChildren && <ChevronRight size={18} strokeWidth={1.75} className={styles.chevron} aria-hidden="true" />}
                  </>
                );

                return (
                  <li key={category.id}>
                    {hasChildren ? (
                      <button type="button" id={rowId(category.id)} data-catalog-row className={styles.row} aria-label={category.title}
                        aria-describedby={preview ? previewId(category.id) : undefined}
                        onClick={() => openCategory(category)}>
                        {label}
                      </button>
                    ) : (
                      <Link data-catalog-row href={category.href ?? categoryHref(category.id)} prefetch={false} onNavigate={() => selectResult(category.id, category.href)} className={styles.row}>
                        {label} <CatalogLinkStatus />
                      </Link>
                    )}
                  </li>
                );
              }} />
          </section>
        );
      })}
    </div>
  );
}
