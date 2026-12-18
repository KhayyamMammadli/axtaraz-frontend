"use client";

import { useState } from "react";
import { businessPhoneNumber } from "./business-contact";
import styles from "./schedule-editor.module.css";

// Never submit unsupported fields through the ownership proxy or mark a draft number as verified.
export function BusinessConfigPreview({ phone }: { phone: string }) {
  const [phones, setPhones] = useState<{ number: string; purpose: string }[]>([]);
  const [number, setNumber] = useState("");
  const [purpose, setPurpose] = useState("Satış");
  const current = businessPhoneNumber(number);
  const duplicate = current && (current === businessPhoneNumber(phone) || phones.some(row => row.number === current));
  return <details className={styles.preview}>
    <summary>Əlavə telefonlar · yerli önbaxış</summary>
    <p>Sınaq nömrələri saxlanmır və yayımlanmır.</p>
    <div className={styles.phones}>
      <input type="tel" aria-label="Əlavə nömrə" inputMode="tel" placeholder="050 123 45 67" value={number}
        onChange={event => setNumber(event.target.value)} maxLength={20}/>
      <select aria-label="Telefonun təyinatı" value={purpose} onChange={event => setPurpose(event.target.value)}>
        <option>Satış</option><option>Dəstək</option>
      </select>
      <button type="button" disabled={!current || Boolean(duplicate)} onClick={() => {
        if (!current || duplicate) return;
        setPhones([...phones, { number: current, purpose }]);
        setNumber("");
      }}>Əlavə et</button>
    </div>
    {duplicate && <p role="alert">Bu nömrə artıq siyahıdadır.</p>}
    {phones.map(row => <div key={row.number} className={styles.phones}>
      <span>{row.purpose} · +{row.number} · Təsdiqlənməyib</span>
      <button type="button" onClick={() => setPhones(phones.filter(item => item !== row))}>Sil</button>
    </div>)}
  </details>;
}
