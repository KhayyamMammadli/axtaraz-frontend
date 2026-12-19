"use client";

import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import type { CatalogCategory } from "./catalog-tree";
import type { productTypeStrip } from "./product-type-strip";
import { ProductTypeIcon } from "./product-type-icon";
import styles from "./subcategory-strip.module.css";

type Item = Pick<CatalogCategory, "id" | "title" | "iconId" | "photoKey" | "image"> & { href: string };

export type CategoryNavigation = {
  parentId: number;
  heading: ReactNode;
  items: Item[];
};

export function SubcategoryStrip({ parentId, heading, items, types, onSelect, pending }: CategoryNavigation & {
  types: ReturnType<typeof productTypeStrip>;
  onSelect: (value: string) => void;
  pending: boolean;
}) {
  const id = useId();
  const rail = useRef<HTMLElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const parentIcon = getCatalogCategoryIcon(parentId);
  const count = items.length + (types?.options.length ?? 0);
  const selected = types?.selected.at(-1);

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const update = () => {
      setCanLeft(node.scrollLeft > 1);
      setCanRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", update);
    };
  }, [count]);

  useEffect(() => {
    const node = rail.current;
    if (!selected || !node) return;
    const target = Array.from(node.querySelectorAll("button")).find(button => button.value === selected);
    if (!target) return;
    const box = target.getBoundingClientRect();
    const viewport = node.getBoundingClientRect();
    if (box.left < viewport.left - 1 || box.right > viewport.right + 1) {
      node.scrollLeft += box.left - viewport.left;
    }
  }, [selected, count]);

  function move(direction: number) {
    const node = rail.current;
    if (!node || node.children.length < 2) return;
    const step = node.children[1].getBoundingClientRect().left - node.children[0].getBoundingClientRect().left;
    const distance = step > 0 ? Math.max(1, Math.round(node.clientWidth / step)) * step : node.clientWidth;
    node.scrollBy({ left: direction * distance, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  if (!count) return heading;

  return <>
    <div className={styles.top}>
      {heading}
      {(canLeft || canRight) && <div className={styles.controls}>
        <button type="button" aria-label="Alt kateqoriyaları sola sürüşdür" aria-controls={id} disabled={!canLeft} onClick={() => move(-1)}>
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Alt kateqoriyaları sağa sürüşdür" aria-controls={id} disabled={!canRight} onClick={() => move(1)}>
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      </div>}
    </div>
    <nav id={id} ref={rail} className={styles.rail} aria-label="Alt kateqoriyalar">
      {types?.options.map(({ value, label }) => {
        const active = types.selected.includes(value);
        return <button key={types.field.key + value} type="button" title={label} value={value}
          aria-pressed={active} aria-disabled={pending} onClick={() => onSelect(value)}>
          <span className={styles.art} aria-hidden="true">
            <ProductTypeIcon value={value} label={label} category={parentId} />
            {active && <Check className={styles.check} size={16} strokeWidth={3} />}
          </span>
          <span>{label}</span>
        </button>;
      })}
      {items.map(item => {
        const iconId = item.iconId ?? item.id;
        const Icon = getCatalogCategoryIcon(iconId, parentIcon);
        return <Link key={item.id} href={item.href} title={item.title} prefetch={false}>
          <span className={styles.art} aria-hidden="true">
            <CatalogPhotoIcon categoryId={item.photoKey ?? iconId} src={item.photoKey || item.iconId ? undefined : item.image} size={56} fallback={<Icon size={26} strokeWidth={1.7} />} />
          </span>
          <span>{item.title}</span>
        </Link>;
      })}
    </nav>
  </>;
}
