"use client";

import Link from "next/link";
import { CatalogChildren } from "./catalog-children";
import { ArrowUpRight, ChevronRight, type LucideIcon } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { getCatalogCategoryIcon } from "./catalog-category-icons";
import { CatalogPhotoIcon } from "./catalog-photo-icon";
import { CatalogRootIllustration, hasCatalogRootIllustration } from "./catalog-root-illustrations";
import { categoryHref, type CatalogCategory } from "./catalog-panel-data";
import { CatalogQuickFilters, getCatalogQuickFilter } from "./catalog-quick-filters";
import styles from "./catalog-panel-desktop.module.css";

function moveWithinColumn(event: KeyboardEvent<HTMLUListElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-catalog-row]")];
  const current = rows.findIndex(row => row.closest("li")?.contains(document.activeElement));
  if (current === -1) return;
  const next = event.key === "ArrowDown" ? current + 1 : current - 1;
  event.preventDefault();
  rows[next]?.focus();
}

export function DesktopCatalog({ categories, close }: { categories: CatalogCategory[]; close: () => void }) {
  const [path, setPath] = useState<CatalogCategory[]>(() => {
    const firstBranch = categories.find(category => category.children.length > 0);
    return firstBranch ? [firstBranch] : [];
  });
  const [interacted, setInteracted] = useState(false);
  const prefix = useId();
  const levels = useRef<HTMLDivElement>(null);
  const columnId = (id: number) => `${prefix}-catalog-column-${id}`;
  const rowId = (id: number) => `${prefix}-catalog-row-${id}`;

  function preview(category: CatalogCategory, depth: number) {
    setInteracted(true);
    setPath(current => {
      if (current[depth]?.id === category.id) return current;
      if (category.children.length || getCatalogQuickFilter(category.id)) return [...current.slice(0, depth), category];
      return current.length > depth ? current.slice(0, depth) : current;
    });
  }

  function openColumn(category: CatalogCategory, depth: number, focus: boolean) {
    preview(category, depth);
    requestAnimationFrame(() => {
      const track = levels.current;
      const column = document.getElementById(columnId(category.id));
      if (!track || !column) return;
      const right = column.offsetLeft + column.offsetWidth;
      if (right > track.scrollLeft + track.clientWidth) track.scrollLeft = right - track.clientWidth;
      if (column.offsetLeft < track.scrollLeft) track.scrollLeft = column.offsetLeft;
      if (focus) column.querySelector<HTMLElement>("[data-catalog-search], [data-catalog-row]")?.focus({ preventScroll: true });
    });
  }

  function renderRow(category: CatalogCategory, depth: number, parentIcon?: LucideIcon) {
    const branch = category.children.length > 0;
    const quick = getCatalogQuickFilter(category.id);
    const active = path[depth]?.id === category.id;
    const Icon = getCatalogCategoryIcon(category.iconId ?? category.id, parentIcon);
    const rootIllustrated = depth === 0 && hasCatalogRootIllustration(category.id);
    const pointerProps = {
      onPointerEnter: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") preview(category, depth);
      },
      onFocus: () => preview(category, depth),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "ArrowRight" && (branch || quick)) {
          event.preventDefault();
          openColumn(category, depth, true);
        }
        if (event.key === "ArrowLeft" && depth > 0) {
          event.preventDefault();
          document.getElementById(rowId(path[depth - 1].id))?.focus();
        }
      },
    };
    const label = <>
      <span className={styles.icon} aria-hidden="true">
        <CatalogPhotoIcon categoryId={category.photoKey ?? category.iconId ?? category.id} src={category.photoKey || category.iconId ? undefined : category.image} size={depth === 0 ? 34 : 30} fallback={
          rootIllustrated ? <CatalogRootIllustration categoryId={category.id} size={28} /> : <Icon size={depth === 0 ? 20 : 18} strokeWidth={1.7} />
        } />
      </span>
      <span className={styles.name}>
        {category.title} {!category.href && <span className={styles.count}>({category.count})</span>}
      </span>
      {branch && <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />}
    </>;

    if (quick && !branch) {
      return <li key={category.id} className={styles.quickRow} data-active={active || undefined}>
        <Link id={rowId(category.id)} href={category.href ?? categoryHref(category.id)} prefetch={false} className={styles.row}
          data-catalog-row onNavigate={close} {...pointerProps}>{label}</Link>
        <button type="button" className={styles.quickExpand}
          aria-label={`${category.title} · ${quick === "make" ? "Markalar" : "Elan növləri"}`}
          aria-expanded={active} aria-controls={active ? columnId(category.id) : undefined}
          onClick={() => openColumn(category, depth, true)} onKeyDown={pointerProps.onKeyDown}>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </li>;
    }

    return <li key={category.id}>
      {branch ? (
        <button type="button" id={rowId(category.id)} className={styles.row} data-catalog-row
          data-active={active && interacted || undefined} data-initial={active && !interacted || undefined} aria-expanded={active} aria-controls={active ? columnId(category.id) : undefined}
          onClick={event => openColumn(category, depth, event.detail === 0)} {...pointerProps}>
          {label}
        </button>
      ) : (
        <Link href={category.href ?? categoryHref(category.id)} prefetch={false} className={styles.row} data-catalog-row
          onNavigate={close} {...pointerProps}>
          {label}
        </Link>
      )}
    </li>;
  }

  return <div className={styles.layout}>
    <nav className={`${styles.root} ${styles.scrollbar}`} aria-label="Əsas kateqoriyalar">
      <ul className={styles.rows} onKeyDown={moveWithinColumn}>
        {categories.map(category => renderRow(category, 0))}
      </ul>
    </nav>
    <div className={`${styles.levels} ${styles.scrollbar}`} ref={levels}>
      {path.map((category, depth) => {
        const parentIcon = getCatalogCategoryIcon(category.id);
        const quick = category.children.length ? undefined : getCatalogQuickFilter(category.id);
        return <section key={category.id} id={columnId(category.id)} className={styles.level} aria-label={category.title}>
          <div className={styles.heading}>
            <h2>{category.title}</h2>
            <Link href={category.href ?? categoryHref(category.id)} prefetch={false} onNavigate={close} aria-label={`${category.title} üzrə bütün elanlar`}>
              Hamısı <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {quick
            ? <CatalogQuickFilters kind={quick} categoryId={category.id} close={close} moveWithinColumn={moveWithinColumn}
                focusParent={() => document.getElementById(rowId(category.id))?.focus()} />
            : <CatalogChildren parent={category} items={category.children} className={`${styles.rows} ${styles.levelRows} ${styles.scrollbar}`}
                onKeyDown={moveWithinColumn} focusParent={() => document.getElementById(rowId(category.id))?.focus()}
                renderRow={child => renderRow(child, depth + 1, parentIcon)} />}
        </section>;
      })}
    </div>
  </div>;
}
