"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { CustomSelect } from "@/components/custom-select";
import { isNumericFilterDraft } from "@/features/search/filter-number";
import type { AdType } from "./ad-types";
import { topicLine } from "./catalog-additions";
import { descriptionAttributes, appendAttribute } from "./description-attributes";
import styles from "./description-picker.module.css";

export function DescriptionPicker({ category, topic, values, variant, nativeIds, description, onChange }: {
  category: string; topic?: string; values: Record<number, string>; variant: AdType; nativeIds: number[];
  description: string; onChange: (value: string) => void;
}) {
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  const fields = descriptionAttributes(category, values, variant, nativeIds)
    .filter(field => !topic || (field.id !== "topic" &&
      (field.id !== "phone_part" || topic === "phone-parts") &&
      (field.id !== "phone_accessory" || topic === "phone-cases")));
  const selected = fields.find(field => field.id === key);
  if (!fields.length) return null;

  function append() {
    if (!selected) return;
    const result = appendAttribute(description, selected, value);
    if (result.next === undefined) return setNotice(result.error);
    if (result.next.length + topicLine(category, topic).length > 200) return setNotice("Təsvirdə kifayət qədər yer yoxdur.");
    onChange(result.next);
    setNotice(selected.label + " təsvirə əlavə olundu.");
    setValue("");
    setKey("");
  }
  return <details className={styles.box}>
    <summary>Təsvirə xüsusiyyət əlavə et <ChevronDown size={16}/></summary>
    <p>Seçdiyiniz məlumat elanın mətninə yazılacaq. Orada dəyişə və ya silə bilərsiniz.</p>
    <div className={styles.row}>
      <CustomSelect label="Xüsusiyyət" placeholder="Xüsusiyyət seçin" value={selected?.id ?? ""}
        options={fields.map(field => ({ value: field.id, label: field.label }))}
        onChange={next => { setKey(next); setValue(""); setNotice(""); }}/>
      {selected && (selected.choices
        ? <CustomSelect label={selected.label} placeholder="Dəyər seçin" value={value}
            options={Object.entries(selected.choices).map(([id, label]) => ({ value: id, label }))}
            onChange={next => { setValue(next); setNotice(""); }}/>
        : <input type="text" inputMode={selected.integer ? "numeric" : selected.input ? "text" : "decimal"} aria-label={selected.label}
            placeholder={selected.input?.placeholder ?? (selected.unit ? "Dəyər, " + selected.unit : "Dəyər")} value={value} maxLength={selected.input ? 24 : 12}
            onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); append(); } }}
            onChange={event => {
              if (selected.input || isNumericFilterDraft(event.target.value, selected.integer ? "integer" : "decimal")) setValue(event.target.value);
              setNotice("");
            }}/>)}
      {selected && <button className={styles.add} type="button" disabled={!value} onClick={append}><Plus size={16}/>Əlavə et</button>}
    </div>
    {notice && <p role="status">{notice}</p>}
  </details>;
}
