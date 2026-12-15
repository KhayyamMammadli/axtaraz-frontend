"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Clock3 } from "lucide-react";
import styles from "./business-profile.module.css";

/** Monday first, matching the API's work_days numbering (1 = Bazar ertəsi … 7 = Bazar). */
const week = [
  "Bazar ertəsi",
  "Çərşənbə axşamı",
  "Çərşənbə",
  "Cümə axşamı",
  "Cümə",
  "Şənbə",
  "Bazar",
];
const englishDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const bakuWeekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Asia/Baku" });
type BusinessSchedule = { workDays?: string[]; names?: string[] };

function currentWeekday() {
  return englishDays.indexOf(bakuWeekday.format(new Date()));
}

function scheduledDays({ workDays, names }: BusinessSchedule) {
  const numbered = (workDays ?? []).map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 7).map(day => day - 1);
  const open = new Set(numbered.length ? numbered : (names ?? []).map(name => week.indexOf(name)));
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

/** The current API only returns days, without opening and closing times. */
export function BusinessHours({ workDays, names }: BusinessSchedule) {
  // Today is read in the browser, in Baku time, so the server and the first render agree.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday(currentWeekday());
  }, []);
  const open = scheduledDays({ workDays, names });

  if (!open.size) return null;
  const isWorkDay = today !== null && open.has(today);
  return <details className={styles.hours}>
    <summary className={styles.fact}>
      <Clock3 size={18}/>
      <span>İş qrafiki<strong>
        {today === null ? "İş günləri" : isWorkDay ? "Bu gün iş günüdür" : "Bu gün istirahətdir"}
        <ChevronDown size={15}/>
      </strong></span>
    </summary>
    <ol className={styles.week}>
      {week.map((day, index) => <li key={day} aria-current={today === index ? "date" : undefined}>
        <span>{day}</span><span>{open.has(index) ? "İş günü" : "İstirahət"}</span>
      </li>)}
    </ol>
  </details>;
}
