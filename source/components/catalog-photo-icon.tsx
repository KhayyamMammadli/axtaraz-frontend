"use client";

import { useState, type ReactNode } from "react";
import index from "./catalog-photo-index.json";
import styles from "./catalog-photo-icon.module.css";

type AtlasCell = {
  file: string;
  columns: number;
  rows: number;
  cell: number;
  trim?: number;
};

const photos: Partial<Record<string, AtlasCell>> = index;

export function CatalogPhotoIcon({ categoryId, size, fallback }: {
  categoryId: number | string;
  size: number;
  fallback: ReactNode;
}) {
  const [failedFile, setFailedFile] = useState<string>();
  const photo = photos[categoryId];
  if (!photo || photo.file === failedFile) return fallback;

  const { file, columns, rows, cell, trim = 0 } = photo;
  const primary = typeof categoryId === "number" && categoryId >= 1 && categoryId <= 28;
  const cellSize = size + trim * 2;
  const column = cell % columns;
  const row = Math.floor(cell / columns);

  return (
    <span className={styles.frame} style={{ width: size, height: size }} data-catalog-photo={categoryId}>
      <img
        className={styles.atlas}
        src={file}
        alt=""
        loading={primary ? "eager" : "lazy"}
        fetchPriority={primary ? "high" : "auto"}
        decoding="async"
        draggable={false}
        style={{
          width: columns * cellSize,
          height: rows * cellSize,
          left: -column * cellSize - trim,
          top: -row * cellSize - trim,
        }}
        onError={() => setFailedFile(file)}
      />
    </span>
  );
}
