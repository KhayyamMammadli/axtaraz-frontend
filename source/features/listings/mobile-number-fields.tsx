"use client";

import { useId, useState, type ClipboardEvent } from "react";
import { mobilePrefixes, parseMobileNumber, type MobileNumber } from "./mobile-numbers";
import styles from "./mobile-number.module.css";

export function MobileNumberFields({ number, onChange, hintId }: {
  number: MobileNumber;
  onChange: (number: MobileNumber) => void;
  hintId?: string;
}) {
  const id = useId();
  const [error, setError] = useState("");
  function paste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").trim();
    setError("");
    const complete = parseMobileNumber(pasted);
    if (complete) {
      event.preventDefault();
      onChange(complete);
      return;
    }
    const subscriber = pasted.replace(/[\s-]/g, "");
    if (/^\d{7}$/.test(subscriber)) {
      event.preventDefault();
      onChange({ ...number, digits: subscriber });
      return;
    }
    const input = event.currentTarget;
    const selected = (input.selectionEnd ?? 0) - (input.selectionStart ?? 0);
    if (!/^\d+$/.test(pasted) || number.digits.length - selected + pasted.length > 7) {
      event.preventDefault();
      setError("Tam mobil nömrəni və ya son 7 rəqəmi daxil edin. Nömrə dəyişdirilmədi.");
    }
  }

  return <div className={styles.fields}>
    <div data-floating>
      <label htmlFor={`${id}-prefix`}>Prefiks</label>
      <select id={`${id}-prefix`} required value={number.prefix}
        onChange={event => onChange({ ...number, prefix: event.target.value })}>
        <option value="">Seçin</option>
        {mobilePrefixes.map(prefix => <option key={prefix} value={prefix}>0{prefix}</option>)}
      </select>
    </div>
    <div data-floating>
      <label htmlFor={`${id}-digits`}>Son 7 rəqəm</label>
      <input id={`${id}-digits`} value={number.digits} placeholder=" " required type="text"
        inputMode="numeric" autoComplete="off" spellCheck={false}
        aria-describedby={hintId} maxLength={7} pattern="[0-9]{7}" onPaste={paste}
        onChange={event => {
          setError("");
          const digits = event.target.value.replace(/\s/g, "");
          if (/^[0-9]{0,7}$/.test(digits)) onChange({ ...number, digits });
        }} />
      {error && <small role="alert">{error}</small>}
    </div>
  </div>;
}
