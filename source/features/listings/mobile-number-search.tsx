"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Plus } from "lucide-react";
import { emptyMobileNumber, mobilePrefixes, mobilePrefixGroups, MOBILE_NUMBERS_CATEGORY, parseMobileNumber, writeMobileNumberQuery, type MobileNumberQuery } from "./mobile-numbers";
import { SearchButton } from "@/components/search-button";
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
  const caption = useId();
  const positions = useRef<Array<HTMLInputElement | null>>([]);
  const lastRequested = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [local, setLocal] = useState<MobileNumberQuery | null>(null);
  const [pending, startTransition] = useTransition();
  const draft = local ?? applied;
  const canClear = Boolean(draft.prefix || draft.digits || applied.prefix || applied.digits);
  const groupedPrefix = draft.prefix.includes("|");

  useEffect(() => {
    function reset() {
      clearTimeout(timer.current);
      lastRequested.current = null;
      setLocal(null);
    }
    window.addEventListener("popstate", reset);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("popstate", reset);
    };
  }, []);

  function apply(filter: MobileNumberQuery) {
    clearTimeout(timer.current);
    // Read the latest URL so changes to other filters during typing are preserved.
    const query = new URLSearchParams(window.location.search);
    const previous = query.toString();
    if (parseMobileNumber(query.get("title") ?? "")) query.delete("title");
    writeMobileNumberQuery(query, filter);
    query.delete("page");
    const search = query.toString();
    if (pending && lastRequested.current === search) return;
    startTransition(() => {
      if (pending || search !== previous) {
        lastRequested.current = search;
        router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
      }
      setLocal(null);
    });
  }

  function update(next: MobileNumberQuery, immediate = false) {
    clearTimeout(timer.current);
    setLocal(next);
    if (immediate) apply(next);
    else timer.current = setTimeout(() => apply(next), 350);
  }

  function focusPosition(index: number) {
    const input = positions.current[index];
    input?.focus();
    input?.select();
  }

  function enterDigits(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const entered = value.slice(0, positionCount - index);
    update({ ...draft, digits: putDigits(draft.digits, index, entered || "?") });
    if (entered) focusPosition(Math.min(positionCount - 1, index + entered.length));
  }

  return <form className={`${filterStyles.plateFilter} ${styles.searchForm}`} aria-label="Mobil nömrə üzrə axtarış" aria-busy={pending}
    onSubmit={event => { event.preventDefault(); apply(draft); }}>
    <p className={styles.hint} id={caption}>
      Boş xana istənilən rəqəmə uyğundur.<span> Tam nömrəni də yapışdıra bilərsiniz.</span>
      {groupedPrefix && <strong className={styles.groupHint}> {prefixLabel(draft.prefix)}</strong>}
    </p>
    <div className={styles.searchFields}>
      <div className={styles.numberControls}>
        <div>
          <label htmlFor={`${caption}-prefix`}>Prefiks</label>
          <div className={styles.prefixPicker}>
            <span className={styles.prefixFace} aria-hidden="true">
              {groupedPrefix ? "Qrup" : draft.prefix ? `0${draft.prefix}` : "Kod"}<ChevronDown size={13}/>
            </span>
            <select id={`${caption}-prefix`} value={draft.prefix} aria-describedby={groupedPrefix ? caption : undefined}
              onChange={event => update({ ...draft, prefix: event.target.value }, true)}>
              <option value="">Hamısı</option>
              {mobilePrefixes.map(prefix => <option key={prefix} value={prefix}>0{prefix}</option>)}
              <optgroup label="Prefiks qrupları">
                {mobilePrefixGroups.map(group => <option key={group} value={group}>{prefixLabel(group)}</option>)}
              </optgroup>
            </select>
          </div>
        </div>
        <fieldset className={styles.positions} aria-describedby={caption}>
          <legend>Son 7 rəqəm</legend>
          <div className={styles.positionGroups}>
            {positionGroups.map(group => <div className={styles.positionGroup} key={group[0]}>
              {group.map(index => <input key={index} ref={input => { positions.current[index] = input; }}
                aria-label={`Rəqəm ${index + 1}`} type="text" inputMode="numeric" autoComplete="off"
                placeholder="–" value={draft.digits[index]?.replace("?", "") ?? ""}
                onFocus={event => event.currentTarget.select()}
                onChange={event => enterDigits(index, event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    apply(draft);
                  }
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
                    update(complete, true);
                    focusPosition(positionCount - 1);
                    return;
                  }
                  const digits = pasted.replace(/[\s-]/g, "");
                  if (!/^\d{1,7}$/.test(digits)) return;
                  enterDigits(digits.length === positionCount ? 0 : index, digits);
                }}/>)}
            </div>)}
          </div>
        </fieldset>
      </div>
      <div className={styles.searchActions}>
        <button type="button" className={styles.clear} disabled={!canClear} aria-label="Nömrə filtrlərini təmizlə" onClick={event => {
          event.currentTarget.form?.querySelector("select")?.focus();
          update(emptyMobileNumber, true);
        }}>Təmizlə</button>
        <SearchButton label="Nömrəni axtar" pending={pending} />
      </div>
    </div>
    {showCreateLink && <Link className={styles.place} href={`/ad/create?category=${MOBILE_NUMBERS_CATEGORY}`} prefetch={false}>
        <Plus size={16} aria-hidden="true" /> Nömrə elanı yerləşdir
    </Link>}
  </form>;
}
