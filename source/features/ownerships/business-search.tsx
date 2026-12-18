"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { SearchButton } from "@/components/search-button";
import styles from "./business-profile.module.css";

type Props = {
  query: string;
  href: (term: string) => string;
  onSearch: () => void;
};

export function BusinessSearch({ query, href, onSearch }: Props) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const lastRequested = useRef(query);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    // A response for an earlier keystroke must never overwrite the current draft.
    if (!pending && timer.current === undefined && document.activeElement !== input.current) {
      setValue(query);
      lastRequested.current = query;
    }
  }, [query, pending]);

  function apply(term: string) {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    const normalized = term.trim();
    if (normalized === lastRequested.current && normalized === query) return;
    lastRequested.current = normalized;
    onSearch();
    startTransition(() => router.replace(href(normalized), { scroll: false }));
  }

  function edit(next: string, composing = false) {
    setValue(next);
    window.clearTimeout(timer.current);
    if (composing) return;
    if (!next.trim()) apply("");
    else timer.current = window.setTimeout(() => apply(next), 250);
  }

  return <form className={styles.search} role="search" aria-label="Biznes elanları" aria-busy={pending}
    onSubmit={event => { event.preventDefault(); apply(value); }}>
    <input ref={input} type="text" name="q" value={value} maxLength={200} enterKeyHint="search" autoComplete="off"
      aria-label="Bu biznesin elanlarında axtar" placeholder="Bu biznesin elanlarında axtar..."
      onChange={event => edit(event.target.value, (event.nativeEvent as InputEvent).isComposing)}
      onCompositionEnd={event => edit(event.currentTarget.value)}
      onKeyDown={event => { if (event.key === "Escape" && value) edit(""); }}/>
    {value && <button type="button" className={styles.clearSearch} aria-label="Biznes axtarışını təmizlə"
      onPointerDown={event => event.preventDefault()} onClick={() => { edit(""); input.current?.focus(); }}><X size={17}/></button>}
    <SearchButton label="Bu biznesin elanlarında axtar" pending={pending} />
  </form>;
}
