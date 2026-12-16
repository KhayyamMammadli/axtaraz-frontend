"use client";

import { formatCount } from "./format-count";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { priceRangeError, removePriceLabel } from "@/features/search/price-range";
import styles from "./search-filters.module.css";
import { NumericFilterInput } from "./numeric-filter-input";

type PriceRange = { min: string; max: string };

const emptyPrice: PriceRange = { min: "", max: "" };

function readPrice(form: HTMLFormElement): PriceRange {
  const values = new FormData(form);
  return { min: String(values.get("price_from") ?? ""), max: String(values.get("price_to") ?? "") };
}

export function QuickPriceFilter({ id, label, params, applied, resultCount, onApply, getPreviewCount }: {
  id: string;
  label: string;
  params: readonly (readonly [string, string])[];
  applied?: PriceRange;
  resultCount: number;
  onApply: (draft: PriceRange) => void;
  getPreviewCount?: (draft: PriceRange, signal: AbortSignal) => Promise<number>;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const current = applied ?? emptyPrice;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(current);
  const [preview, setPreview] = useState<{ draft: PriceRange; count: number }>();

  const error = priceRangeError(draft, label);
  const hasApplied = Boolean(current.min || current.max);
  const hasDraft = Boolean(draft.min || draft.max);
  const isUnchanged = draft.min === current.min && draft.max === current.max;
  const removesApplied = hasApplied && (!hasDraft || isUnchanged);
  const count = isUnchanged ? resultCount : preview?.draft === draft ? preview.count : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !("showPopover" in dialog) || !dialog.matches(":popover-open") || !formRef.current) return;
    setDraft(readPrice(formRef.current));
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open || isUnchanged || error || !getPreviewCount) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const count = await getPreviewCount(draft, controller.signal);
        if (!controller.signal.aborted) setPreview({ draft, count });
      } catch {
        // The form can still be applied if the count preview is unavailable.
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [draft, error, getPreviewCount, isUnchanged, open]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = readPrice(event.currentTarget);
    setDraft(next);
    if (priceRangeError(next, label)) return;
    dialogRef.current?.hidePopover();
    onApply(next);
  }

  function clear() {
    if (removesApplied) {
      dialogRef.current?.hidePopover();
      onApply(emptyPrice);
    } else {
      const form = formRef.current;
      if (!form) return;
      const minimum = form.elements.namedItem("price_from");
      const maximum = form.elements.namedItem("price_to");
      if (minimum instanceof HTMLInputElement) {
        minimum.value = "";
        minimum.focus();
      }
      if (maximum instanceof HTMLInputElement) maximum.value = "";
      setDraft(emptyPrice);
    }
  }

  return <aside id={id} ref={dialogRef} popover="auto" role="dialog" aria-label={label}
    className={`${styles.drawer} ${styles.priceDrawer} ${styles.nativePrice}`}
    onToggle={event => {
      const visible = event.currentTarget.matches(":popover-open");
      setOpen(visible);
      const form = formRef.current;
      if (!form) return;
      if (!visible) HTMLFormElement.prototype.reset.call(form);
      setDraft(readPrice(form));
    }}>
    <form ref={formRef} action="/full-search" method="get" onSubmit={apply}>
      {params.map(([name, value], index) => <input key={`${name}-${index}`} type="hidden" name={name} value={value} />)}
      <header className={styles.drawerHeader}>
        <h2>{label}</h2>
        <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Bağla"><X size={25}/></button>
      </header>
      <div className={styles.drawerBody}>
        <div className={styles.price}>
          <NumericFilterInput name="price_from" aria-label={`Minimum ${label.toLowerCase()}`} placeholder="Min ₼" format="price"
            currentValue={draft.min} initialValue={current.min} onValueChange={min => setDraft(previous => ({ ...previous, min }))}
            aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
          <span aria-hidden="true">—</span>
          <NumericFilterInput name="price_to" aria-label={`Maksimum ${label.toLowerCase()}`} placeholder="Maks ₼" format="price"
            currentValue={draft.max} initialValue={current.max} onValueChange={max => setDraft(previous => ({ ...previous, max }))}
            aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
        </div>
        {error && <p id={`${id}-error`} className={styles.priceError} role="alert">{error}</p>}
      </div>
      <footer className={styles.drawerFooter}>
        <button type="button" className={styles.reset} disabled={!hasDraft && !hasApplied} onClick={clear}>{removesApplied ? removePriceLabel(label) : "Təmizlə"}</button>
        <button type="submit" className={styles.results} disabled={Boolean(error)} aria-live="polite">
          {count === undefined ? "Nəticələri göstər" : `${formatCount(count)} nəticə göstər`}
        </button>
      </footer>
    </form>
  </aside>;
}
