"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Ownership } from "./api";
import { BusinessEditor } from "./business-editor";
import { storefrontKey } from "./storefront";
import { menuKey, readMenu } from "./profile-menu";
import { useCardAccess } from "./use-card-access";
import { loadRevision } from "./profile-revision-api";
import { loadForm } from "./business-form-store";
import type { Editing } from "./business-form";
import styles from "./business-form.module.css";

export function BusinessRevision({ business, fromAccount = false }: { business: Ownership; fromAccount?: boolean }) {
  const access = useCardAccess(business);
  const key = menuKey(business.id, access.ownerId, false);
  const back = fromAccount ? "/account/businesses" : "/ownerships/" + business.id;
  const [state, setState] = useState<Editing>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setState(undefined);
    setError("");
    if (!key) return;
    let current = true;
    Promise.all([loadRevision(business), loadForm(key)]).then(([record, draft]) => {
      if (!current) return;
      const settings = readMenu(localStorage.getItem(key));
      const savedHome = localStorage.getItem(storefrontKey(key)!);
      setState({ ...record, draft, settings, home: savedHome ? readMenu(savedHome) : undefined, key, back });
    }).catch(reason => {
      if (current) setError(reason instanceof Error ? reason.message : "Biznes məlumatları açılmadı.");
    });
    return () => { current = false; };
  }, [business, key, back, attempt]);
  if (key && state?.key === key) return <BusinessEditor key={key} edit={state} initialPlan={business.level} initialPeriod={30}/>;
  return <section className={styles.receipt}>
    <h1>Biznesi redaktə et</h1>
    <p role="status">{error || (access.failed ? "Redaktə icazəsi yoxlanılmadı." :
      access.checking || access.allowed ? "Biznes məlumatları yüklənir…" : "Yalnız səlahiyyətli hesab biznesi redaktə edə bilər.")}</p>
    <Link href={back}>Geri qayıt</Link>
    {error && <button onClick={() => setAttempt(n => n + 1)}>Yenidən yoxla</button>}
    {access.failed && <button onClick={() => window.location.reload()}>Yenidən yoxla</button>}
  </section>;
}
