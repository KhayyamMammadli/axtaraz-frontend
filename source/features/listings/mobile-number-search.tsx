"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { MobileNumberFields } from "./mobile-number-fields";
import { emptyMobileNumber, mobilePatternLabels, MOBILE_NUMBERS_CATEGORY, parseMobileNumber, writeMobileNumberQuery, type MobileNumberQuery } from "./mobile-numbers";
import filterStyles from "@/features/filters/search-filters.module.css";
import styles from "./mobile-number.module.css";

export function MobileNumberSearch({ applied = emptyMobileNumber }: { applied?: MobileNumberQuery }) {
  const router = useRouter();
  const params = useSearchParams();
  const caption = useId();
  const appliedKey = JSON.stringify(applied);
  const [draftSource, setDraftSource] = useState(appliedKey);
  const [draft, setDraft] = useState(applied);
  const [pending, startTransition] = useTransition();
  const hasDraft = Boolean(draft.prefix || draft.digits || draft.pattern);

  if (draftSource !== appliedKey) {
    setDraftSource(appliedKey);
    setDraft(applied);
  }

  function apply(filter?: MobileNumberQuery) {
    const query = new URLSearchParams(params);
    if (parseMobileNumber(query.get("title") ?? "")) query.delete("title");
    writeMobileNumberQuery(query, filter);
    if (query.toString() !== params.toString()) {
      startTransition(() => router.push(`/full-search?${query}`, { scroll: false }));
    }
  }

  return <form className={`${filterStyles.plateFilter} ${styles.searchForm}`} aria-label="Mobil nömrə üzrə axtarış"
    onSubmit={event => { event.preventDefault(); apply(draft); }}>
    <div className={styles.searchFields}>
      <MobileNumberFields number={draft} onChange={number => setDraft({ ...draft, ...number })}
        searching anywhere={draft.mode === "anywhere"} hintId={caption} />
      <button className={styles.submit} type="submit" disabled={pending}><Search size={16} aria-hidden="true" /> Nömrəni axtar</button>
      <Link className={styles.place} href={`/ad/create?category=${MOBILE_NUMBERS_CATEGORY}`} prefetch={false}>
        <Plus size={16} aria-hidden="true" /> Nömrə elanı yerləşdir
      </Link>
    </div>
    <p className={styles.hint} id={caption}>
      {draft.mode === "anywhere" ? "Yazdığınız ardıcıllıq son 7 rəqəmin istənilən yerində ola bilər." : "Tam nömrəni yapışdırın və ya bilinməyən rəqəmin yerinə «?» yazın."}
    </p>
    <div className={styles.choices} role="group" aria-label="Nömrənin düzülüşü">
      <button type="button" aria-pressed={draft.mode === "anywhere"} onClick={() => setDraft(current => ({
        ...current,
        mode: current.mode === "anywhere" ? undefined : "anywhere",
        digits: current.mode === "anywhere" ? current.digits : current.digits.replace(/\?/g, ""),
      }))}>İstənilən yerdə</button>
      {Object.entries(mobilePatternLabels).map(([pattern, label]) => <button key={pattern} type="button"
        aria-pressed={draft.pattern === pattern} onClick={() => setDraft(current => ({
          ...current, pattern: current.pattern === pattern ? undefined : pattern as MobileNumberQuery["pattern"],
        }))}>{label}</button>)}
      {(hasDraft || applied.prefix || applied.digits || applied.pattern) && <button type="button" className={styles.clear}
        onClick={event => {
          event.currentTarget.form?.querySelector("select")?.focus();
          setDraft(emptyMobileNumber);
          apply();
        }}>Nömrə filtrlərini təmizlə</button>}
    </div>
  </form>;
}
