"use client";

import { useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./reorder.module.css";

/**
 * Reordering of the added pictures by dragging: only the index of a picture in the array changes, and the form sends
 * the file names in that order (payload `images`). Used by the announcement, business and blog forms.
 *
 *   const reorder = useDragReorder(pictures, setPictures);
 *   pictures.map((picture, index) => <div key={picture.id} {...reorder.bind(index)}>…<ReorderButtons reorder={reorder} index={index}/></div>)
 */
export function useDragReorder<T>(items: T[], onReorder: (next: T[]) => void, disabled = false) {
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  function move(source: number, target: number) {
    if (disabled || source === target || source < 0 || target < 0 || source >= items.length || target >= items.length) return;
    const next = [...items];
    const [item] = next.splice(source, 1);
    next.splice(target, 0, item);
    onReorder(next);
  }

  function reset() { setFrom(null); setOver(null); }

  function bind(index: number, className = "") {
    return {
      draggable: !disabled && items.length > 1,
      className: [className, styles.item, from === index ? styles.dragging : "", over === index && from !== null && from !== index ? styles.over : ""].filter(Boolean).join(" "),
      onDragStart: (event: DragEvent<HTMLElement>) => {
        if (disabled) return;
        setFrom(index);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      },
      // A picture dragged over another one; files dragged from the computer are left to the upload box
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (from === null) return;
        event.preventDefault(); event.stopPropagation();
        event.dataTransfer.dropEffect = "move";
        if (over !== index) setOver(index);
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        if (from === null) return;
        event.preventDefault(); event.stopPropagation();
        move(from, index);
        reset();
      },
      onDragEnd: reset,
    };
  }

  return { bind, move, count: items.length, disabled };
}

/** Left / right buttons: the same reordering for touch screens and the keyboard, where dragging is not available */
export function ReorderButtons({ reorder, index }: { reorder: { move: (source: number, target: number) => void; count: number; disabled: boolean }; index: number }) {
  if (reorder.count < 2) return null;
  return <span className={styles.buttons}>
    <button type="button" aria-label="Şəkli əvvələ çək" disabled={reorder.disabled || index === 0} onClick={() => reorder.move(index, index - 1)}><ChevronLeft size={14}/></button>
    <button type="button" aria-label="Şəkli sona çək" disabled={reorder.disabled || index === reorder.count - 1} onClick={() => reorder.move(index, index + 1)}><ChevronRight size={14}/></button>
  </span>;
}
