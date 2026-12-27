import { Check, FileText } from "lucide-react";
import { listingLevelLabels, serviceDescriptions, type ListingLevel } from "./listing-level";
import { ListingLevelIcon } from "./listing-level-icon";
import styles from "./promotion.module.css";

const options = ["regular", "urgent", "vip", "premium"] as const;
export function PromotionPicker({ value, onChange }: {
  value?: ListingLevel;
  onChange: (value?: ListingLevel) => void;
}) {
  const selected = value ?? "regular";
  return <fieldset className={styles.picker}>
    <legend>Elanın görünürlüğü</legend>
    <div className={styles.options}>
      {options.map(option => <label key={option} className={styles.option}>
        <input type="radio" name="promotion" value={option} checked={selected === option}
          onChange={() => onChange(option === "regular" ? undefined : option)}/>
        <span aria-hidden="true">{option === "regular" ? <FileText size={19}/> : <ListingLevelIcon level={option}/>}</span>
        {option === "regular" ? "Adi elan" : listingLevelLabels[option]}
        <i aria-hidden="true">{selected === option && <Check size={12} strokeWidth={3}/>}</i>
      </label>)}
    </div>
    <p aria-live="polite">{value ? serviceDescriptions[value] : "Reklamı sonradan da seçə bilərsiniz."}
      {value && <small>Təsdiqdən sonra «Elanlarım»da müddəti seçin və ödənişlə aktivləşdirin.</small>}</p>
  </fieldset>;
}
