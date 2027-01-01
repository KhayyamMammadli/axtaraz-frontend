import { useState } from "react";
import { CustomSelect } from "@/components/custom-select";
import type { ListingFieldOption } from "./edit-api";
import type { ListingEditorValues } from "./listing-editor-draft";
import { documentPair } from "./posting-fields";
import styles from "./create-listing.module.css";

type Pair = NonNullable<ReturnType<typeof documentPair>>;

export function DocumentChoice({ pair, editor, change }: {
  pair: Pair; editor: ListingEditorValues; change: (answers: Record<number, string>) => void;
}) {
  const { document, status } = pair;
  const deed = editor.selectedIndex(status);
  const kind = editor.selectedIndex(document);
  const conflict = deed === "no" && kind === "deed";
  const id = "listing-field-" + document.id;
  const options = document.options.filter(item => !item.disabled || item.index === kind)
    .map(item => ({ value: item.index, label: item.value }));
  return <div data-floating>
    <label htmlFor={id}>Sənəd</label>
    <CustomSelect id={id} label="Sənəd" clearLabel="Seçimi sil"
      value={conflict ? "" : kind || (deed === "yes" ? "deed" : deed === "no" ? "no-deed" : "")}
      options={[...options, { value: "no-deed", label: "Çıxarış yoxdur" }]}
      onChange={answer => change({
        [status.id]: answer === "deed" ? "yes" : answer === "no-deed" ? "no" : "",
        [document.id]: answer === "no-deed" ? "" : answer,
      })}/>
    {conflict && <p className={styles.error} role="alert">Sənəd məlumatları uyğun gəlmir. Düzgün sənədi seçin.</p>}
  </div>;
}

export function SuggestedValue({ field, suggestions, value, onChange }: {
  field: ListingFieldOption; suggestions: string[]; value: string; onChange: (text: string) => void;
}) {
  const [manual, setManual] = useState(false);
  const id = "listing-field-" + field.id;
  const custom = manual || (value && !suggestions.includes(value));
  return <div data-floating>
    <label htmlFor={id}>{field.title} {field.required && <em>*</em>}</label>
    {custom ? <>
      <input id={id} type="text" value={value} required={field.required} maxLength={field.max || undefined}
        placeholder={field.title + " daxil edin"} onChange={event => onChange(event.target.value)}/>
      <button type="button" className={styles.inlineAction} onClick={() => { setManual(false); onChange(""); }}>Siyahıdan seç</button>
    </> : <CustomSelect id={id} label={field.title} value={value} required={field.required}
      clearLabel={field.required ? undefined : "Seçimi sil"}
      options={[...suggestions.map(value => ({ value, label: value })), { value: "custom", label: "Özüm yazım", alwaysVisible: true }]}
      onChange={next => { setManual(next === "custom"); onChange(next === "custom" ? "" : next); }}/>}
  </div>;
}

type Combination = NonNullable<ReturnType<typeof import("./posting-steps").postingCombination>>;

export function CombinedChoice({ pair, change, children }: {
  pair: Combination; change: (answers: Record<number, string>) => void; children: React.ReactNode;
}) {
  const [manual, setManual] = useState(false);
  const { first, second, choices, selected } = pair;
  const id = "listing-field-" + first.id;
  const label = second.id === 47 ? "Məhsul və qoşulma növü" : "Məhsul və çeşidi";
  if (manual || pair.custom) return <>
    {children}
    {!pair.custom && <button type="button" className={styles.inlineAction} onClick={() => setManual(false)}>Siyahıdan seç</button>}
  </>;
  return <div data-floating className={styles.combined}>
    <label htmlFor={id}>{label} <em>*</em></label>
    <CustomSelect id={id} label={label} value={selected < 0 ? "" : String(selected)} required
      options={[...choices.map((choice, index) => ({ value: String(index), label: choice.join(" · ") })),
        { value: "manual", label: "Ayrı-ayrı yaz", alwaysVisible: true }]}
      onChange={value => {
        if (value === "manual") { setManual(true); return; }
        const choice = choices[Number(value)];
        if (choice) change({ [first.id]: choice[0], [second.id]: choice[1] });
      }}/>
  </div>;
}
