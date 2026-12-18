"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import type { CatalogCategory } from "./catalog-panel-data";
import { SearchMark } from "./search-mark";
import styles from "./catalog-children.module.css";

export function CatalogChildren({ parent, items, renderRow, className, onKeyDown, focusParent }: {
  parent: CatalogCategory | null;
  items: CatalogCategory[];
  renderRow: (category: CatalogCategory) => ReactNode;
  className: string;
  onKeyDown?: (event: KeyboardEvent<HTMLUListElement>) => void;
  focusParent?: () => void;
}) {
  const [text, setText] = useState("");
  const term = normalizeCatalogText(text);
  const visible = term ? items.filter(item => normalizeCatalogText(item.title).includes(term)) : items;
  return <div className={styles.wrap}>
    {parent && items.length > 8 && <label className={styles.search}>
      <SearchMark size={13}/>
      <input type="search" aria-label={parent.title + " üzrə alt kateqoriya axtar"} data-catalog-search
        placeholder="Alt kateqoriya axtar" value={text} onChange={event => setText(event.target.value)}
        onKeyDown={event => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            event.currentTarget.closest("label")?.nextElementSibling?.querySelector<HTMLElement>("button,a")?.focus();
          } else if (event.key === "ArrowLeft" && !text && focusParent) {
            event.preventDefault();
            focusParent();
          }
        }} />
    </label>}
    <ul className={className} onKeyDown={onKeyDown}>
      {visible.map(renderRow)}
      {!visible.length && <li className={styles.empty} role="status">Uyğun alt kateqoriya tapılmadı.</li>}
    </ul>
  </div>;
}
