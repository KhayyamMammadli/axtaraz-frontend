"use client";

import { useState, type ReactNode } from "react";
import { useCategoryImage } from "./category-images";
import styles from "./catalog-photo-icon.module.css";

const topicPrefix = "topic-";

/**
 * Picture of a category: its own image from the API (categories.attachment on storage.axtar.az).
 * `src` is that image when the caller has the category node; otherwise it is looked up by the id.
 * Discovery topics ("topic-{key}") are not categories (no row, no API image): their pictures are static files.
 * `priority`: the picture is in the first screen (home shortcuts), it loads at once with high priority.
 */
export function CatalogPhotoIcon({ categoryId, size, fallback, src, priority = false }: {
  categoryId: number | string;
  size: number;
  fallback: ReactNode;
  src?: string | null;
  priority?: boolean;
}) {
  const [failedFile, setFailedFile] = useState<string>();
  const key = String(categoryId);
  const topic = key.startsWith(topicPrefix) ? `/img/catalog-photos/topics/${key.slice(topicPrefix.length)}.webp` : undefined;
  const stored = useCategoryImage(src || topic || !/^\d+$/.test(key) ? undefined : Number(key));
  const file = src || topic || stored;
  if (!file || file === failedFile) return fallback;

  return (
    <span className={styles.frame} style={{ width: size, height: size }} data-catalog-photo={categoryId}>
      <img
        className={styles.photo}
        src={file}
        alt=""
        width={size}
        height={size}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        draggable={false}
        onError={() => setFailedFile(file)}
      />
    </span>
  );
}
