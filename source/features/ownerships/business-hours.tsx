"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Clock3 } from "lucide-react";
import { businessSchedule } from "./business-schedule";
import type { Ownership } from "./api";
import styles from "./business-profile.module.css";

function useHours(business: Ownership) {
  const [hours, setHours] = useState<ReturnType<typeof businessSchedule>>(null);
  useEffect(() => {
    const update = () => setHours(businessSchedule(business, new Date()));
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      update();
      timer = window.setTimeout(refresh, 60000 - Date.now() % 60000);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [business]);
  return hours;
}

export function BusinessHoursStatus({ business }: { business: Ownership }) {
  const hours = useHours(business);
  const label = hours?.label ?? "İş qrafiki göstərilməyib";
  return <span className="bcard-hours-status" role="img" aria-label={label}>
    <i className={hours?.open ? styles.openDot : undefined} aria-hidden="true" />
    <span className="bcard-hours-tooltip" aria-hidden="true">{label}</span>
  </span>;
}

export function BusinessHours({ business }: { business: Ownership }) {
  const hours = useHours(business);
  if (!hours && !business.work_schedule && !business.work_days?.length && !business.work_day_names?.length) return null;
  return <details className={styles.hours}>
    <summary className={styles.fact}>
      <Clock3 size={18}/>
      <span>İş qrafiki<strong>{hours?.label ?? business.localProfile?.hours ?? "İş günləri"}<ChevronDown size={15}/></strong></span>
    </summary>
    <ol className={styles.week}>
      {hours?.rows.map(({ name, label }, index) => <li key={name} aria-current={hours.weekday === index + 1 ? "date" : undefined}>
        <span>{name}</span><span>{label}</span>
      </li>)}
    </ol>
  </details>;
}
