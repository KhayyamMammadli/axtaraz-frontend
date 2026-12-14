"use client";

import { SearchMark } from "@/components/search-mark";
import { useId, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import filterStyles from "@/features/filters/search-filters.module.css";
import { PlateNumberFields } from "./plate-number-fields";
import { emptyPlate, platePatternLabels, plateSearchKey, type PlateSearchPattern, writePlateSearch } from "./registration-plates";
import styles from "./registration-plate-search.module.css";

export function RegistrationPlateSearch({ applied = emptyPlate }: { applied?: PlateSearchPattern }) {
  const router = useRouter();
  const params = useSearchParams();
  const hint = useId();
  const appliedKey = plateSearchKey(applied);
  const [draftSource, setDraftSource] = useState(appliedKey);
  const [draft, setDraft] = useState(applied);
  const [pending, startTransition] = useTransition();

  if (draftSource !== appliedKey) {
    setDraftSource(appliedKey);
    setDraft(applied);
  }

  function apply(plate: PlateSearchPattern) {
    const query = new URLSearchParams(params);
    writePlateSearch(query, plate);
    if (query.toString() !== params.toString()) {
      startTransition(() => router.push(`/full-search?${query}`, { scroll: false }));
    }
  }

  return <form aria-label="Qeydiyyat nişanı üzrə axtarış" className={`${filterStyles.plateFilter} ${styles.form}`} onSubmit={event => {
    event.preventDefault();
    if (!pending) apply(draft);
  }}>
    <div className={styles.controls}>
      <PlateNumberFields plate={draft} onChange={plate => setDraft({ ...draft, ...plate })}
        onClear={plate => apply({ ...draft, ...plate })} search hintId={hint} />
      <button type="submit" className={styles.submit} aria-disabled={pending}>
        <SearchMark size={16} /> {pending ? "Axtarılır…" : "Nömrəni axtar"}
      </button>
    </div>
    <p id={hint} className={styles.hint}>Tam nömrəni yapışdırın və ya bilinməyən hərf və rəqəmin yerinə «?» yazın.</p>
    <div className={styles.patterns} role="group" aria-label="Rəqəm düzülüşü">
      {Object.entries(platePatternLabels).map(([value, label]) => {
        const selected = draft.pattern === value;
        return <button type="button" key={value} className={styles.pattern} aria-pressed={selected} aria-disabled={pending}
          onClick={() => {
            if (pending) return;
            const next = { ...draft, pattern: selected ? undefined : value as PlateSearchPattern["pattern"] };
            setDraft(next);
            apply(next);
          }}>{label}</button>;
      })}
      {(draft.region || draft.series || draft.serial || draft.pattern) && <button type="button" className={styles.clear} aria-disabled={pending}
        onClick={event => {
          if (pending) return;
          event.currentTarget.form?.querySelector("input")?.focus();
          setDraft(emptyPlate);
          apply(emptyPlate);
        }}>Nömrə filtrlərini təmizlə</button>}
    </div>
  </form>;
}
