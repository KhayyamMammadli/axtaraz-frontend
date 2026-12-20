"use client";

import { useEffect, useRef } from "react";
import { EditFiltersButton } from "./subscription-editor";
import Link from "next/link";
import { Bell, Trash2 } from "lucide-react";
import { searchSubscriptionsEnabled } from "./availability";
import { frequencies } from "./tracking";
import { usePrices, useSubscriptions } from "./use-tracking";
import styles from "./plus.module.css";

export function SavedTracking() {
  const searches = useSubscriptions();
  const prices = usePrices();
  const watched = prices.rows.filter(row => row.watching);
  const count = searches.rows.length + watched.length;
  const unread = new Set(searches.rows.flatMap(row => row.paused ? [] : row.unread)).size;
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (details.current && window.location.hash === "#subscriptions") {
      details.current.open = true;
      details.current.scrollIntoView({ block: "nearest" });
    }
  }, [Boolean(count)]);
  if (!count) return null;
  return <details ref={details} id="subscriptions" className={styles.saved}>
    <summary><Bell size={16}/>{searchSubscriptionsEnabled ? "Axtarış və qiymət izləmə" : "Qiymət izləmə"} {unread ? <span className={styles.newMatches}>{unread} yeni</span> : "· " + count}</summary>
    <p className={styles.hint}>{searchSubscriptionsEnabled
      ? "Abunəlikləri idarə etmək və yenilikləri yoxlamaq üçün axtarışı və ya elanı açın."
      : "Qiymət dəyişikliyinə baxmaq üçün elanı açın."}</p>
    {searches.rows.map(row => <div key={row.href}>
      <Link href={row.href} prefetch={false}>{row.label}
        <small>{row.paused ? "Dayandırılıb" : frequencies[row.frequency]}{row.unread.length > 0 && " · " + row.unread.length + " yeni"}</small>
      </Link>
      <EditFiltersButton compact row={row} update={searches.update}/>
      <button aria-label={row.label + " abunəliyini sil"} onClick={() => searches.update(list => list.filter(item => item.href !== row.href))}><Trash2 size={17}/></button>
    </div>)}
    {watched.map(row => <div key={row.href}>
      <Link href={row.href} prefetch={false}>{row.label}<small>{row.drop ? row.drop + " ₼ ucuzlaşıb" : "Qiymət izlənir"}</small></Link>
      <button aria-label={row.label + " izləməsini sil"} onClick={() => prices.update(list => list.filter(item => item.href !== row.href))}><Trash2 size={17}/></button>
    </div>)}
    {(searches.error || prices.error) && <p role="alert">{searches.error || prices.error}</p>}
  </details>;
}
