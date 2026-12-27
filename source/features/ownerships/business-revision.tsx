"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/features/auth/session";
import { BusinessEditor } from "./business-editor";
import { initialAreas } from "./business-areas";
import { loadRecord } from "./business-save";
import type { Editing } from "./business-form";
import { publicHrefOfOwner, settingsFrom } from "./business-page-data";
import styles from "./business-form.module.css";

/** Edit form of an own business, in any status: everything it shows comes from the account API */
export function BusinessRevision({ id, fromAccount = false }: { id: number; fromAccount?: boolean }) {
  const { customer, loading } = useSession();
  const owner = customer?.id;
  const [state, setState] = useState<Editing & { owner: number }>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setState(undefined);
    setError("");
    if (!owner) return;
    const controller = new AbortController();
    loadRecord(id, controller.signal).then(({ source, page }) => {
      if (controller.signal.aborted) return;
      const { menu, home } = settingsFrom(page);
      setState({ owner, source, page, settings: initialAreas(source, menu), home, back: fromAccount ? "/account/businesses" : publicHrefOfOwner(source) });
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Biznes məlumatları açılmadı.");
    });
    return () => controller.abort();
  }, [id, owner, attempt, fromAccount]);
  if (state && state.owner === owner) return <BusinessEditor key={owner + "-" + id} edit={state} initialPlan={state.source.level} initialPeriod={30}/>;
  return <section className={styles.receipt}>
    <h1>Biznesi redaktə et</h1>
    <p role="status">{error || (loading || owner ? "Biznes məlumatları yüklənir…" : "Biznesi yalnız sahibi redaktə edə bilər.")}</p>
    <Link prefetch={false} href="/account/businesses">Bizneslərimə qayıt</Link>
    {error && <button onClick={() => setAttempt(n => n + 1)}>Yenidən yoxla</button>}
  </section>;
}
