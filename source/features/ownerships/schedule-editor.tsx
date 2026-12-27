"use client";

import { useState } from "react";
import { bakuDate } from "./business-time";
import { interval, week, type Schedule } from "./business-schedule";
import styles from "./schedule-editor.module.css";

type Props = { days: number[]; value: Schedule; onChange: (value: Schedule) => void };

export function ScheduleEditor({ days, value, onChange }: Props) {
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("18:00");
  const [previous, setPrevious] = useState<Schedule>();
  const range = start + "–" + end;
  function apply() {
    if (!interval(range)) return;
    const next = { ...value.days };
    for (const day of days) next[day] = [range];
    setPrevious(value);
    onChange({ ...value, days: next });
  }
  function change(day: number, rows: string[]) {
    const next = { ...value.days };
    setPrevious(undefined);
    if (rows.length) next[day] = rows;
    else delete next[day];
    onChange({ ...value, days: next });
  }

  return <div className={styles.schedule}>
    {days.length > 1 && <div className={styles.quick}>
      <label>Başlanğıc<input type="time" value={start} onChange={event => setStart(event.target.value)}/></label>
      <label>Son<input type="time" value={end} onChange={event => setEnd(event.target.value)}/></label>
      <button type="button" disabled={!interval(range)} onClick={apply}>Hamısına tətbiq et ({days.length})</button>
      {previous && <button type="button" onClick={() => { onChange(previous); setPrevious(undefined); }}>Geri al</button>}
    </div>}
    <SpecialDays value={value} change={exceptions => {
      setPrevious(undefined);
      onChange({ ...value, exceptions });
    }}/>
    {week.map((name, index) => {
      const day = index + 1;
      if (!days.includes(day)) return null;
      const rows = value.days?.[day] ?? [];
      return <div key={day} className={styles.day}>
        <div><strong>{name}</strong>
          <button type="button" onClick={() => change(day, [...rows, "–"])}>+ Saat əlavə et</button>
        </div>
        {rows.map((row, pos) => {
          const [start, end] = row.split(/[–-]/);
          const overnight = start && end && end < start;
          return <div key={pos}>
            <input type="time" aria-label={name + " · açılış " + (pos + 1)} value={start || ""}
              onChange={event => change(day, rows.map((item, i) => i === pos ? event.target.value + "–" + end : item))}/>
            <span>–</span>
            <input type="time" aria-label={name + " · bağlanış " + (pos + 1)} value={end || ""}
              onChange={event => change(day, rows.map((item, i) => i === pos ? start + "–" + event.target.value : item))}/>
            <button type="button" aria-label={name + " · intervalı sil " + (pos + 1)} onClick={() => change(day, rows.filter((_, i) => i !== pos))}>Sil</button>
            {overnight && <small>Növbəti gün</small>}
            {start && end && !interval(row) && <small role="alert">Açılış və bağlanış saatları fərqli olmalıdır.</small>}
          </div>;
        })}
      </div>;
    })}
  </div>;
}

function SpecialDays({ value, change }: { value: Schedule; change: (exceptions: Record<string, string[]>) => void }) {
  const [date, select] = useState("");
  const [closed, setClosed] = useState(true);
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("15:00");
  const range = start + "–" + end;
  const entries = Object.entries(value.exceptions ?? {}).sort(([a], [b]) => a.localeCompare(b));
  return <details id="special-days" className={styles.preview}>
    <summary>Bayram və xüsusi iş günləri{entries.length > 0 && " (" + entries.length + ")"}</summary>
    <p>Seçdiyiniz tarixdə həftəlik qrafik əvəzinə bu qayda işləyəcək.</p>
    <div className={styles.quick}>
      <label>Xüsusi tarix<input type="date" min={bakuDate()} value={date} onChange={e => select(e.target.value)}/></label>
      <label>İş rejimi<select value={closed ? "closed" : "open"} onChange={e => setClosed(e.target.value === "closed")}>
        <option value="closed">İstirahət günü</option><option value="open">Fərqli saatlar</option>
      </select></label>
      {!closed && <>
        <label>Açılış<input type="time" value={start} onChange={e => setStart(e.target.value)}/></label>
        <label>Bağlanış<input type="time" value={end} onChange={e => setEnd(e.target.value)}/></label>
      </>}
      <button type="button" disabled={!date || date < bakuDate() || (!closed && !interval(range))} onClick={() => {
        change({ ...value.exceptions, [date]: closed ? [] : [range] });
        select("");
      }}>{value.exceptions?.[date] ? "Günü yenilə" : "Günü əlavə et"}</button>
    </div>
    {!closed && !interval(range) && <small role="alert">Açılış və bağlanış saatlarını yoxlayın.</small>}
    {!closed && start > end && <small>Bağlanış növbəti günə düşür.</small>}
    <div className={styles.day} aria-live="polite">
      {entries.map(([day, times]) => <div key={day}>
        <span>{day.split("-").reverse().join(".")} · {times.join(", ") || "İstirahət"}</span>
        <button type="button" aria-label={day + " üçün qaydanı sil"} onClick={() => {
          const next = { ...value.exceptions };
          delete next[day];
          change(next);
        }}>Sil</button>
      </div>)}
    </div>
  </details>;
}
