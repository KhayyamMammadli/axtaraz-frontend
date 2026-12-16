"use client";

import { useEffect, useState } from "react";
import { paidPackageBalance } from "./payment-review";
import styles from "./payment-flow.module.css";

export function PaidBalance({ businessId, packageId, expectedEnd }: { businessId: number; packageId: number; expectedEnd?: string | null }) {
  const [balance, setBalance] = useState<number | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    paidPackageBalance(businessId, packageId, controller.signal, expectedEnd).then(value => {
      if (!controller.signal.aborted) setBalance(value?.remaining ?? null);
    }).catch(() => { if (!controller.signal.aborted) setBalance(null); });
    return () => controller.abort();
  }, [businessId, packageId, expectedEnd, attempt]);
  if (balance === null) return <p className={styles.error} role="status">Paket qalığı hələ təsdiqlənməyib.
    <button type="button" onClick={() => { setBalance(undefined); setAttempt(n => n + 1); }}>Qalığı yoxla</button></p>;
  return <p className={styles.statusHint} role="status">{balance == null ? "Paket qalığı yoxlanılır…" : "Hesabda qalan elan sayı · " + balance}</p>;
}
