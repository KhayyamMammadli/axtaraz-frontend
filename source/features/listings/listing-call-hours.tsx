"use client";

import { useEffect, useState } from "react";
import { businessSchedule, type Schedule } from "@/features/ownerships/business-schedule";
import styles from "./product-detail.module.css";

export function ListingCallHours({ schedule }: { schedule: Schedule }) {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const hours = now && businessSchedule({ work_schedule: schedule }, now);
  if (!hours) return null;
  return <details className={styles.callHours}>
    <summary>Zəng saatları · {hours.label}</summary>
    {hours.rows.map(row => <div key={row.name}><span>{row.name}</span><span>{row.label}</span></div>)}
  </details>;
}
