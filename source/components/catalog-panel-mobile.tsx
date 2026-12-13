"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { getCatalogCategoryIcon } from "./catalog-category-icons";
import { CatalogPhotoIcon } from "./catalog-photo-icon";
import { CatalogRootIllustration, hasCatalogRootIllustration } from "./catalog-root-illustrations";
import { categoryHref, type CatalogCategory } from "./catalog-panel-data";
import styles from "./catalog-panel-mobile.module.css";

export function MobileCatalog({ categories, close }: { categories: CatalogCategory[]; close: () => void }) {
  const [depth, setDepth] = useState(0);
  const [path, setPath] = useState<CatalogCategory[]>([]);
  const prefix = useId();
  const track = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<string | null>(null);
  const rowId = (categoryId: number) => `${prefix}-category-${categoryId}`;
  const backId = (categoryId: number) => `${prefix}-back-${categoryId}`;
  const previewId = (categoryId: number) => `${prefix}-preview-${categoryId}`;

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
    setDepth(depth + 1);
  }

  function goBack(category: CatalogCategory) {
    nextFocus.current = rowId(category.id);
    setDepth(depth - 1);
  }

  return (
    <div className={styles.track} ref={track} style={{ transform: `translate3d(${-depth * 100}%, 0, 0)` }}>
      {[null, ...path].map((parent, index) => {
        const items = parent?.children ?? categories;
        const parentIcon = parent ? getCatalogCategoryIcon(parent.id) : undefined;

        return (
          <section key={parent?.id ?? "root"} className={styles.pane} style={{ insetInlineStart: `${index * 100}%` }}
            aria-label={parent?.title ?? "Əsas kateqoriyalar"} inert={index !== depth}>
            {parent && (
              <div className={styles.heading}>
                <button type="button" id={backId(parent.id)} onClick={() => goBack(parent)}
                  aria-label={index > 1 ? "Əvvəlki kateqoriyaya qayıt" : "Kateqoriyalara qayıt"} className={styles.back}>
                  <ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <h2>{parent.title}</h2>
                <Link href={categoryHref(parent.id)} prefetch={false} onNavigate={close}
                  aria-label={`${parent.title} üzrə bütün elanlar`} className={styles.all}>
                  Hamısı
                </Link>
              </div>
            )}
            <ul className={styles.list}>
              {items.map(category => {
                const Icon = getCatalogCategoryIcon(category.id, parentIcon);
                const rootIllustrated = index === 0 && hasCatalogRootIllustration(category.id);
                const preview = category.children.slice(0, 3).map(child => child.title).join(" · ");
                const label = (
                  <>
                    <span className={styles.icon} data-root={index === 0 || undefined} aria-hidden="true">
                      <CatalogPhotoIcon categoryId={category.id} size={index === 0 ? 31 : 27} fallback={
                        rootIllustrated ? <CatalogRootIllustration categoryId={category.id} size={31} /> : <Icon size={index === 0 ? 22 : 19} strokeWidth={1.7} />
                      } />
                    </span>
                    <span className={styles.label}>
                      <span className={styles.title}>{category.title} <span className={styles.count}>({category.count})</span></span>
                      {preview && <span id={previewId(category.id)} className={styles.preview}>{preview}</span>}
                    </span>
                    {preview && <ChevronRight size={20} strokeWidth={1.8} className={styles.chevron} aria-hidden="true" />}
                  </>
                );

                return (
                  <li key={category.id}>
                    {preview ? (
                      <button type="button" id={rowId(category.id)} className={styles.row} aria-label={category.title}
                        aria-describedby={previewId(category.id)}
                        onClick={() => openCategory(category)}>
                        {label}
                      </button>
                    ) : (
                      <Link href={categoryHref(category.id)} prefetch={false} onNavigate={close} className={styles.row}>{label}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
