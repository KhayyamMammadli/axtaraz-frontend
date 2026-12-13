"use client";

import { useEffect, useState } from "react";
import styles from "./business-profile.module.css";

/** Monday first, matching the API's work_days numbering (1 = Bazar ertəsi … 7 = Bazar). */
const week = [
  { short: "B.e", name: "Bazar ertəsi" },
  { short: "Ç.a", name: "Çərşənbə axşamı" },
  { short: "Ç", name: "Çərşənbə" },
  { short: "C.a", name: "Cümə axşamı" },
  { short: "C", name: "Cümə" },
  { short: "Ş", name: "Şənbə" },
  { short: "B", name: "Bazar" },
];
const englishDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const bakuWeekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Asia/Baku" });
type BusinessSchedule = { workDays?: string[]; names?: string[] };

function currentWeekday() {
  return englishDays.indexOf(bakuWeekday.format(new Date()));
}

function scheduledDays({ workDays, names }: BusinessSchedule) {
  const numbered = (workDays ?? []).map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 7).map(day => day - 1);
  const open = new Set(numbered.length ? numbered : (names ?? []).map(name => week.findIndex(day => day.name === name)));
  open.delete(-1);
  return open;
}

export function BusinessHoursStatus({ workDays, names }: BusinessSchedule) {
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => { setToday(currentWeekday()); }, []);
  const open = scheduledDays({ workDays, names });
  let label = "İş qrafiki göstərilməyib";
  if (open.size > 0 && today !== null && today >= 0) {
    label = open.has(today) ? "Bu gün iş günüdür. Saatlar göstərilməyib." : "Bu gün qeyri-iş günüdür";
  }

  return (
    <span className="bcard-hours-status" role="img" aria-label={label} onMouseEnter={() => setToday(currentWeekday())}>
      <i aria-hidden="true" />
      <span className="bcard-hours-tooltip" aria-hidden="true">{label}</span>
    </span>
  );
}

/** The working week as a strip of seven days, with today marked. */
export function BusinessHours({ workDays, names }: BusinessSchedule) {
  // Today is read in the browser, in Baku time, so the server and the first render agree.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday(currentWeekday());
  }, []);
  const open = scheduledDays({ workDays, names });

  return <div className={styles.block}>
    <h2>
      İş qrafiki
      {open.size > 0 && today !== null && today >= 0 && <span className={styles.today} data-open={open.has(today)}>{open.has(today) ? "Bu gün açıqdır" : "Bu gün istirahət"}</span>}
    </h2>
    {open.size > 0
      ? <ol className={styles.week}>
        {week.map((day, index) => <li key={day.name} data-open={open.has(index)} aria-current={today === index ? "date" : undefined} title={day.name}>
          <span aria-hidden="true">{day.short}</span>
          <span className="sr-only">{day.name}: {open.has(index) ? "iş günü" : "istirahət"}</span>
        </li>)}
      </ol>
      : <p className={styles.blank}>İş günləri qeyd edilməyib</p>}
  </div>;
}
