"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { CatalogCategory } from "@/features/listings/catalog-tree";
import { loadCatalog } from "./catalog-panel-data";

/**
 * Image of every category by its id: categories.attachment of the panel, given by GET {api}/listings/catalog
 * (storage.axtar.az url). A component that has the category node passes its `image` itself; this store serves the
 * ones that only know an id (category picker, sample ads, product type icons, guide covers).
 */
const images = new Map<number, string>();
const listeners = new Set<() => void>();
let request: Promise<void> | null = null;

export function rememberCategoryImages(tree: readonly CatalogCategory[]) {
  let changed = false;
  const walk = (nodes: readonly CatalogCategory[]) => {
    for (const node of nodes) {
      if (node.id > 0 && node.image && images.get(node.id) !== node.image) {
        images.set(node.id, node.image);
        changed = true;
      }
      walk(node.children ?? []);
    }
  };
  walk(tree);
  if (changed) listeners.forEach(listener => listener());
}

function requestImages() {
  // The catalog request is shared with the header catalog (one /api/catalog per page)
  request ??= loadCatalog().then(rememberCategoryImages).catch(() => { request = null; });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** undefined until the catalog is loaded, and on the server (the first render shows the fallback icon) */
export function useCategoryImage(id: number | undefined) {
  const image = useSyncExternalStore(subscribe, () => id === undefined ? undefined : images.get(id), () => undefined);
  useEffect(() => {
    if (id !== undefined && !images.has(id)) requestImages();
  }, [id]);
  return image;
}
