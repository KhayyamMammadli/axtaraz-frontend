"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { descriptionLimit } from "./listing-description";
import styles from "./create-listing.module.css";

export function ListingDescriptionField({ label, required, value, onChange }: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const counter = useId();
  const inputId = useId();
  const remaining = descriptionLimit - value.length;

  // Fallback for browsers without automatic textarea sizing, including closed details.
  useLayoutEffect(() => {
    const input = ref.current;
    if (!input || CSS.supports("field-sizing", "content")) return;
    function resize() {
      if (!input?.clientWidth) return;
      const scroll = input.scrollTop;
      const borders = input.offsetHeight - input.clientHeight;
      input.style.height = "auto";
      input.style.height = input.scrollHeight + borders + "px";
      input.scrollTop = scroll;
    }
    let width = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (width === entry.contentRect.width) return;
      width = entry.contentRect.width;
      resize();
    });
    observer.observe(input);
    resize();
    return () => observer.disconnect();
  }, [value]);

  return <div className={styles.full}>
    {required && <h2 className={styles.descriptionTitle}>
      <label htmlFor={inputId}>{label} <em aria-hidden="true">*</em></label>
    </h2>}
    <div className={styles.textarea}>
      <textarea id={inputId} aria-label={required ? undefined : label} ref={ref} required={required} maxLength={descriptionLimit} rows={3}
        placeholder={required ? "Ətraflı məlumat əlavə edin" : "Nömrə haqqında əlavə məlumat"}
        value={value} onChange={onChange} aria-describedby={counter} aria-invalid={remaining < 0 || undefined}/>
      <span id={counter} data-near-limit={remaining <= 200 || undefined}>
        {remaining < 0 ? `Mətni ${-remaining} simvol qısaldın` : `${value.length} / ${descriptionLimit}`}
      </span>
    </div>
  </div>;
}
