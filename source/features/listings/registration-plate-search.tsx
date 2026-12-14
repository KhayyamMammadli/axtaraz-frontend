"use client";

import { useId, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { PlateNumberFields } from "./plate-number-fields";
import { emptyPlate, type PlateNumber, writePlateSearch } from "./registration-plates";
import styles from "./registration-plate-search.module.css";

export function RegistrationPlateSearch({ applied = emptyPlate }: { applied?: PlateNumber }) {
  const router = useRouter();
  const params = useSearchParams();
  const hint = useId();
  const [draft, setDraft] = useState(applied);
  const [pending, startTransition] = useTransition();

  function apply(plate: PlateNumber) {
    const query = new URLSearchParams(params);
    writePlateSearch(query, plate);
    if (query.toString() !== params.toString()) {
      startTransition(() => router.push(`/full-search?${query}`, { scroll: false }));
    }
  }

  return <form aria-label="Qeydiyyat nişanı üzrə axtarış" className={styles.form} onSubmit={event => {
    event.preventDefault();
    apply(draft);
  }}>
    <div className={styles.controls}>
      <PlateNumberFields plate={draft} onChange={setDraft} onClear={apply} search hintId={hint} />
      <button type="submit" className={styles.submit} disabled={pending}>
        <Search size={16} aria-hidden="true" /> {pending ? "Axtarılır…" : "Nömrəni axtar"}
      </button>
    </div>
    <p id={hint} className={styles.hint}>Tam nömrəni yapışdırmaq və bilinməyən simvol üçün «?» yazmaq olar.</p>
  </form>;
}
