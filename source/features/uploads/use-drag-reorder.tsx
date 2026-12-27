"use client";

import { useState, type DragEvent } from "react";
import styles from "./reorder.module.css";

/**
 * Reordering of the added pictures by dragging: only the index of a picture in the array changes, and the form sends
 * the file names in that order (payload `images`). Used by the announcement, business and blog forms.
 *
 *   const reorder = useDragReorder(pictures, setPictures);
 *   pictures.map((picture, index) => <div key={picture.id} {...reorder.bind(index)}>… </div>)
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
