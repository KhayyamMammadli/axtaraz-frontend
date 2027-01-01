"use client";

import { useId, useState } from "react";
import { ChevronDown, Plus, X } from "lucide-react";
import { CustomSelect } from "@/components/custom-select";
import { isNumericFilterDraft } from "@/features/search/filter-number";
import type { AdType } from "./ad-types";
import { descriptionAttributes, appendAttribute } from "./description-attributes";
import styles from "./description-picker.module.css";

export function DescriptionPicker({ lines = [], category, topic, values, variant, nativeIds, nativeKeys, description, onChange }: {
  lines?: string[]; category: string; topic?: string; values: Record<number, string>; variant: AdType; nativeIds: number[]; nativeKeys: Set<string>;
  description: string; onChange: (value: string[]) => void;
}) {
  const id = useId();
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  const fields = descriptionAttributes(category, values, variant, nativeIds)
    .filter(field => !nativeKeys.has(field.id) && !nativeKeys.has(field.label))
    .filter(field => !topic || (field.id !== "topic" &&
      (field.id !== "phone_part" || topic === "phone-parts") &&
      (field.id !== "phone_accessory" || topic === "phone-cases")));
  const selected = fields.find(field => field.id === key);
  if (!fields.length && !lines.length) return null;

  function append() {
    if (!selected) return;
    const result = appendAttribute([description, ...lines].join("\n"), selected, value);
    if (result.next === undefined) return setNotice(result.error);
    onChange([...lines, result.line]);
    setNotice(selected.label + " təsvirə əlavə olundu.");
    setValue("");
    setKey("");
  }
  return <>
    {!!lines.length && <div className={styles.tags}>
      {lines.map((line, index) => <button key={line} type="button" aria-label={line + " xüsusiyyətini sil"}
        onClick={() => { onChange(lines.filter((_, i) => i !== index)); setNotice(""); }}>
        {line}<X size={14} aria-hidden="true"/>
      </button>)}
    </div>}
    {!!fields.length && <details className={styles.box}>
      <summary>Təsvirə xüsusiyyət əlavə et <ChevronDown size={16}/></summary>
      <p>Seçdiyiniz xüsusiyyətlər təsvirin altında görünəcək.</p>
      <div className={styles.row}>
        <div data-floating>
          <label htmlFor={id}>Xüsusiyyət</label>
          <CustomSelect id={id} label="Xüsusiyyət" placeholder="Xüsusiyyət seçin" value={selected?.id ?? ""}
            options={fields.map(field => ({ value: field.id, label: field.label }))}
            onChange={next => { setKey(next); setValue(""); setNotice(""); }}/>
        </div>
        {selected && <div data-floating>
          <label htmlFor={id + "-value"}>{selected.label}</label>
          {selected.choices
            ? <CustomSelect id={id + "-value"} label={selected.label} placeholder="Dəyər seçin" value={value}
                options={Object.entries(selected.choices).map(([id, label]) => ({ value: id, label }))}
                onChange={next => { setValue(next); setNotice(""); }}/>
            : <input id={id + "-value"} type="text" inputMode={selected.integer ? "numeric" : selected.input ? "text" : "decimal"} aria-label={selected.label}
                placeholder={selected.input?.placeholder ?? (selected.unit ? "Dəyər, " + selected.unit : "Dəyər")} value={value} maxLength={selected.input ? 24 : 12}
                onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); append(); } }}
                onChange={event => {
                  if (selected.input || isNumericFilterDraft(event.target.value, selected.integer ? "integer" : "decimal")) setValue(event.target.value);
                  setNotice("");
                }}/>}
        </div>}
        {selected && <button className={styles.add} type="button" disabled={!value} onClick={append}><Plus size={16}/>Əlavə et</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
    </details>}
  </>;
}
