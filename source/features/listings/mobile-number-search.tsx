"use client";

import { useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Plus, Search } from "lucide-react";
import { emptyMobileNumber, mobilePatternLabels, mobilePrefixes, mobilePrefixGroups, MOBILE_NUMBERS_CATEGORY, parseMobileNumber, writeMobileNumberQuery, type MobileNumberQuery } from "./mobile-numbers";
import filterStyles from "@/features/filters/search-filters.module.css";
import styles from "./mobile-number.module.css";

const positionGroups = [[0, 1, 2], [3, 4], [5, 6]];
const positionCount = 7;
const prefixLabel = (group: string) => group.split("|").map(prefix => `0${prefix}`).join(" / ");

function putDigits(pattern: string, start: number, digits: string) {
  const positions = pattern.padEnd(positionCount, "?");
  const end = start + digits.length;
  return (positions.slice(0, start) + digits + positions.slice(end)).replace(/\?+$/, "");
}

export function MobileNumberSearch({ applied = emptyMobileNumber, showCreateLink = true }: {
  applied?: MobileNumberQuery;
  showCreateLink?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const caption = useId();
  const positions = useRef<Array<HTMLInputElement | null>>([]);
  const appliedKey = JSON.stringify(applied);
  const [draftSource, setDraftSource] = useState(appliedKey);
  const [draft, setDraft] = useState(applied);
  const [pending, startTransition] = useTransition();
  const canClear = Boolean(draft.prefix || draft.digits || draft.pattern || draft.mode
    || applied.prefix || applied.digits || applied.pattern || applied.mode);
  const anywhere = draft.mode === "anywhere";
  const groupedPrefix = draft.prefix.includes("|");

  if (draftSource !== appliedKey) {
    setDraftSource(appliedKey);
    setDraft(applied);
  }

  function apply(filter?: MobileNumberQuery) {
    const query = new URLSearchParams(params);
    if (parseMobileNumber(query.get("title") ?? "")) query.delete("title");
    writeMobileNumberQuery(query, filter);
    if (query.toString() !== params.toString()) {
      const search = query.toString();
      startTransition(() => router.push(search ? `${pathname}?${search}` : pathname, { scroll: false }));
    }
  }

  function focusPosition(index: number) {
    const input = positions.current[index];
    input?.focus();
    input?.select();
  }

  function enterDigits(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const entered = value.slice(0, positionCount - index);
    setDraft(current => ({ ...current, digits: putDigits(current.digits, index, entered || "?") }));
    if (entered) focusPosition(Math.min(positionCount - 1, index + entered.length));
  }

  function toggleAnywhere() {
    setDraft(current => ({
      ...current,
      mode: current.mode === "anywhere" ? undefined : "anywhere",
      digits: current.digits.includes("?") ? "" : current.digits,
    }));
  }

  return <form className={`${filterStyles.plateFilter} ${styles.searchForm}`} aria-label="Mobil nömrə üzrə axtarış" aria-busy={pending}
    onSubmit={event => { event.preventDefault(); apply(draft); }}>
    <p className={styles.hint} id={caption}>
      {anywhere ? "Ardıcıllıq nömrənin istənilən yerində ola bilər." : "Boş xana istənilən rəqəmə uyğundur."}
      {!anywhere && <span> Tam nömrəni də yapışdıra bilərsiniz.</span>}
      {groupedPrefix && <strong className={styles.groupHint}> {prefixLabel(draft.prefix)}</strong>}
    </p>
    <div className={styles.searchFields}>
      <div className={styles.numberControls}>
        <div className={styles.prefixControl}>
          <label htmlFor={`${caption}-prefix`}>Prefiks</label>
          <div className={styles.prefixPicker}>
            <span className={styles.prefixFace} aria-hidden="true">
              {groupedPrefix ? "Qrup" : draft.prefix ? `0${draft.prefix}` : "Kod"}<ChevronDown size={13}/>
            </span>
            <select id={`${caption}-prefix`} value={draft.prefix} aria-describedby={groupedPrefix ? caption : undefined}
              onChange={event => setDraft({ ...draft, prefix: event.target.value })}>
              <option value="">Hamısı</option>
              {mobilePrefixes.map(prefix => <option key={prefix} value={prefix}>0{prefix}</option>)}
              <optgroup label="Prefiks qrupları">
                {mobilePrefixGroups.map(group => <option key={group} value={group}>{prefixLabel(group)}</option>)}
              </optgroup>
            </select>
          </div>
        </div>
        {anywhere ? <div className={styles.sequenceControl}>
          <label htmlFor={`${caption}-sequence`}>Rəqəm ardıcıllığı</label>
          <input id={`${caption}-sequence`} type="text" inputMode="numeric" autoComplete="off"
            aria-describedby={caption} placeholder="777" maxLength={positionCount} value={draft.digits}
            onChange={event => {
              const digits = event.target.value;
              if (/^\d{0,7}$/.test(digits)) setDraft({ ...draft, digits });
            }}/>
        </div> : <fieldset className={styles.positions} aria-describedby={caption}>
          <legend>Son 7 rəqəm</legend>
          <div className={styles.positionGroups}>
            {positionGroups.map(group => <div className={styles.positionGroup} key={group[0]}>
              {group.map(index => <input key={index} ref={input => { positions.current[index] = input; }}
                aria-label={`Rəqəm ${index + 1}`} type="text" inputMode="numeric" autoComplete="off"
                placeholder="–" value={draft.digits[index]?.replace("?", "") ?? ""}
                onFocus={event => event.currentTarget.select()}
                onChange={event => enterDigits(index, event.target.value)}
                onKeyDown={event => {
                  if (event.key === "ArrowLeft" && index > 0) {
                    event.preventDefault();
                    focusPosition(index - 1);
                  }
                  if (event.key === "ArrowRight" && index < positionCount - 1) {
                    event.preventDefault();
                    focusPosition(index + 1);
                  }
                  if (event.key === "Backspace" && !event.currentTarget.value && index > 0) {
                    event.preventDefault();
                    focusPosition(index - 1);
                    enterDigits(index - 1, "");
                  }
                }}
                onPaste={event => {
                  event.preventDefault();
                  const pasted = event.clipboardData.getData("text").trim();
                  const complete = parseMobileNumber(pasted);
                  if (complete) {
                    setDraft(current => ({ ...current, ...complete }));
                    focusPosition(positionCount - 1);
                    return;
                  }
                  const digits = pasted.replace(/[\s-]/g, "");
                  if (!/^\d{1,7}$/.test(digits)) return;
                  enterDigits(digits.length === positionCount ? 0 : index, digits);
                }}/>)}
            </div>)}
          </div>
        </fieldset>}
      </div>
      <div className={styles.searchActions}>
        <button type="button" className={styles.clear} disabled={!canClear} aria-label="Nömrə filtrlərini təmizlə" onClick={event => {
          event.currentTarget.form?.querySelector("select")?.focus();
          setDraft(emptyMobileNumber);
          apply();
        }}>Təmizlə</button>
        <button className={styles.submit} type="submit" disabled={pending}><Search size={16} aria-hidden="true" /> Nömrəni axtar</button>
      </div>
    </div>
    <div className={styles.searchFooter}>
      <div className={styles.choices} role="group" aria-label="Nömrənin düzülüşü">
        <button type="button" aria-pressed={anywhere} onClick={toggleAnywhere}>İstənilən yerdə</button>
        {Object.entries(mobilePatternLabels).map(([pattern, label]) => <button key={pattern} type="button"
          aria-pressed={draft.pattern === pattern} onClick={() => setDraft(current => ({
            ...current, pattern: current.pattern === pattern ? undefined : pattern as MobileNumberQuery["pattern"],
          }))}>{label}</button>)}
      </div>
      <div className={styles.mobileChoices} role="group" aria-label="Nömrənin düzülüşü">
        <button type="button" aria-pressed={anywhere} onClick={toggleAnywhere}>İstənilən yerdə</button>
        <select aria-label="Sonluq" data-selected={Boolean(draft.pattern)} value={draft.pattern ?? ""}
          onChange={event => setDraft({ ...draft, pattern: (event.target.value || undefined) as MobileNumberQuery["pattern"] })}>
          <option value="">Bütün sonluqlar</option>
          {Object.entries(mobilePatternLabels).map(([pattern, label]) => <option key={pattern} value={pattern}>{label}</option>)}
        </select>
      </div>
      {showCreateLink && <Link className={styles.place} href={`/ad/create?category=${MOBILE_NUMBERS_CATEGORY}`} prefetch={false}>
        <Plus size={16} aria-hidden="true" /> Nömrə elanı yerləşdir
      </Link>}
    </div>
  </form>;
}
