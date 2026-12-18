"use client";

import { useState } from "react";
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
