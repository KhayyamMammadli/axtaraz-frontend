"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { bestRecovery, recoveryLabel } from "./recovery-counts";
import type { Recovery } from "./search-recovery";
import styles from "./search-feedback.module.css";

export function RetrySearch({ filtersOnly = false }: { filtersOnly?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <div className={styles.feedback} role="alert">
    <span>{filtersOnly ? "Bəzi filtrlər yüklənmədi." : "Axtarış nəticələri yüklənmədi."}</span>
    <button type="button" disabled={pending} onClick={() => start(() => router.refresh())}>
      {pending ? "Yüklənir…" : "Yenidən cəhd et"}
    </button>
  </div>;
}

export function RelaxSearch({ options }: { options: Recovery[] }) {
  const [best, setBest] = useState<Recovery & { count?: number }>();
  const hasNumberFilter = options.some(option => option.removed);
  useEffect(() => {
    if (options.length < 2 && !hasNumberFilter) return;
    const controller = new AbortController();
    const { signal } = controller;
    void bestRecovery(options, async query => {
      const response = await fetch("/api/search/result-count?" + query, { signal, cache: "no-store" });
      if (!response.ok) return 0;
      const { count } = await response.json();
      return Number.isSafeInteger(count) && count > 0 ? count : 0;
    }, signal).then(result => { if (!signal.aborted) setBest(result); });
    return () => controller.abort();
  }, [options, hasNumberFilter]);

  // Do not suggest clearing the prefix before we know which alternative has results.
  const choice = best ?? (hasNumberFilter ? undefined : options[0]);
  if (!choice) return null;
  return <div className={styles.feedback} aria-live="polite">
    <Link href={"/full-search?" + choice.query} prefetch={false}>
      {recoveryLabel(choice)}
    </Link>
  </div>;
}
