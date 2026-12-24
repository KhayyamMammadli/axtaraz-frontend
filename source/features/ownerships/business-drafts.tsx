"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useSession } from "../auth/session";
import { BusinessDialog } from "./business-dialog";
import { savedDrafts, trialScope, type SavedDraft } from "./business-form-store";
import { offerHref, readOffer } from "./package-draft";
import { useTrial } from "./package-trial";
import type { PackageQuote } from "./package-match";
import styles from "./business-landing.module.css";

export function BusinessDrafts({ fallback }: { fallback: PackageQuote }) {
  const { customer, loading } = useSession();
  const scope = trialScope(customer?.id);
  if (loading) return null;
  return <DraftLinks key={scope} scope={scope} fallback={fallback}/>;
}

function DraftLinks({ scope, fallback }: { scope: string; fallback: PackageQuote }) {
  const { trial, choice } = useTrial();
  const [saved, setSaved] = useState<SavedDraft[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    savedDrafts(scope).then(items => { if (active) setSaved(items); }).catch(() => {
      // The editor reports storage errors. The original draft may still be in memory.
    });
    return () => { active = false; };
  }, [scope]);
  const rows = trial ? [{ id: "", name: trial.name, choice }, ...saved] : saved;
  if (!rows.length) return null;
  function destination(item: SavedDraft) {
    const plan = (item.choice && readOffer(item.choice)?.plan) || fallback;
    return {
      plan,
      href: offerHref(plan.slug, plan.days) + (item.id ? "&draft=" + item.id : ""),
    };
  }
  if (rows.length === 1) return <Link href={destination(rows[0]).href}>Qaralamanı aç</Link>;
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Qaralamalar ({rows.length})</button>
    {open && <BusinessDialog title="Qaralamalar" subtitle="Bu brauzerdə saxlanılıb" onClose={() => setOpen(false)}>
      <div className={styles.drafts}>
        {rows.map((item, i) => {
          const { href, plan } = destination(item);
          return <Link key={item.id} href={href}>
            <span>{item.name.trim() || "Adsız biznes " + (i + 1)}<small>{plan.name} · {plan.days} gün</small></span>
            <ChevronRight size={18} aria-hidden/>
          </Link>;
        })}
      </div>
    </BusinessDialog>}
  </>;
}
