"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import { CustomSelect } from "@/components/custom-select";
import { SearchButton } from "@/components/search-button";
import filterStyles from "@/features/filters/search-filters.module.css";
import { plateRegionOptions } from "./registration-plate-regions";
import { emptyPlateSearch, parsePastedPlate, type PlateSearchFilter, writePlateSearch } from "./registration-plates";
import styles from "./registration-plate-search.module.css";

const seriesOptions = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", letter => ({ value: letter, label: letter }));

function PlateSelect({ label, emptyLabel, value, options, onChange }: {
  label: string;
  emptyLabel: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const selected = options.find(option => option.value === value);
  return <div className={styles.selectField}>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      <option value="">{emptyLabel}</option>
      {value && !selected && <option value={value}>{value}</option>}
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    <span aria-hidden="true">{selected?.label ?? value}</span>
    <ChevronDown size={13} aria-hidden="true" />
  </div>;
}

export function PlateSearchControls({ plate, onChange, onClear, pending }: {
  plate: PlateSearchFilter;
  onChange: (plate: PlateSearchFilter) => void;
  onClear?: (plate: PlateSearchFilter) => void;
  pending?: boolean;
}) {
  const serialInput = useRef<HTMLInputElement>(null);
  const regions = plate.region && !plateRegionOptions.some(option => option.value === plate.region)
    ? [{ value: plate.region, label: plate.region }, ...plateRegionOptions] : plateRegionOptions;
  function update(key: keyof PlateSearchFilter, value: string) {
    const next = { ...plate, [key]: value };
    onChange(next);
    if (!value && !pending) onClear?.(next);
  }

  return (
    <div className={styles.controls} onPasteCapture={event => {
            const pasted = parsePastedPlate(event.clipboardData.getData("text"));
            if (!pasted) return;
            event.preventDefault();
            const { region, series: [firstLetter, secondLetter], serial } = pasted;
            onChange({ region, firstLetter, secondLetter, serial });
          }}>
      <CustomSelect compactFilter label="Region kodu" placeholder="" clearLabel="Bütün regionlar" value={plate.region}
        options={regions} onChange={value => update("region", value)} />
      <PlateSelect label="Birinci hərf" emptyLabel="İstənilən hərf" value={plate.firstLetter}
        options={seriesOptions} onChange={value => update("firstLetter", value)} />
      <PlateSelect label="İkinci hərf" emptyLabel="İstənilən hərf" value={plate.secondLetter}
        options={seriesOptions} onChange={value => update("secondLetter", value)} />
      <div className={styles.serialField}>
        <input ref={serialInput} aria-label="Son 3 rəqəm" type="text" inputMode="numeric" maxLength={3} value={plate.serial}
          onChange={event => onChange({ ...plate, serial: event.target.value.replace(/\D/g, "") })} />
        {plate.serial && <button type="button" aria-label="Son 3 rəqəm sahəsini təmizlə" onClick={() => {
          serialInput.current?.focus();
          update("serial", "");
        }}><X size={14} aria-hidden="true" /></button>}
      </div>
      <SearchButton label="Nömrəni axtar" pending={pending} />
    </div>
  );
}

export function RegistrationPlateSearch({ applied = emptyPlateSearch }: { applied?: PlateSearchFilter }) {
  const router = useRouter();
  const params = useSearchParams();
  const [draft, setDraft] = useState<PlateSearchFilter | null>(null);
  const [pending, startTransition] = useTransition();
  const lastRequested = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const current = draft ?? applied;

  useEffect(() => {
    const reset = () => {
      clearTimeout(timer.current);
      lastRequested.current = null;
      setDraft(null);
    };
    window.addEventListener("popstate", reset);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("popstate", reset);
    };
  }, []);

  function apply(plate: PlateSearchFilter) {
    clearTimeout(timer.current);
    const query = new URLSearchParams(window.location.search);
    writePlateSearch(query, plate);
    query.delete("page");
    if (pending && lastRequested.current === query.toString()) return;
    startTransition(() => {
      if (pending || query.toString() !== params.toString()) {
        lastRequested.current = query.toString();
        // /category/{slug} keeps its path: the category is not in the query there
        router.replace(`${window.location.pathname.startsWith("/category/") ? window.location.pathname : "/full-search"}?${query}`, { scroll: false });
      }
      setDraft(null);
    });
  }

  function update(next: PlateSearchFilter) {
    clearTimeout(timer.current);
    setDraft(next);
    if (next.serial && next.serial !== current.serial && next.serial.length < 3) {
      timer.current = setTimeout(() => apply(next), 350);
    } else {
      apply(next);
    }
  }

  return <form aria-label="Qeydiyyat nişanı üzrə axtarış" aria-busy={pending} className={`${filterStyles.plateFilter} ${styles.form}`} onSubmit={event => {
    event.preventDefault();
    apply(current);
  }}>
    <PlateSearchControls plate={current} onChange={update} pending={pending} />
  </form>;
}
