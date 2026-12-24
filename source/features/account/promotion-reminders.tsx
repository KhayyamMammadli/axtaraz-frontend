import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Listing } from "../listings/data";
import { ListingLevelIcon, listingLevelLabels } from "../listings/listing-level-icon";
import { readIntents, updateIntent, type PromotionIntent } from "../listings/promotion-intent";
import { PromoteListingDialog } from "../payments/service-dialogs";
import styles from "./promotion-reminders.module.css";

export function PromotionReminders({ owner, active, onPaid }: {
  owner: number; active: Listing[]; onPaid: () => void;
}) {
  const [rows, setRows] = useState<PromotionIntent[]>([]);
  const [selection, setSelection] = useState<{ intent: PromotionIntent; listing: Listing }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const refresh = () => setRows(readIntents(owner));
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [owner]);

  function dismiss(intent: PromotionIntent) {
    setFailed(!updateIntent(owner, intent.key));
    setRows(current => current.filter(item => item.key !== intent.key));
  }

  return <>
    {rows.map(intent => <div className={styles.reminder} key={intent.key}>
      <span aria-hidden="true"><ListingLevelIcon level={intent.level}/></span>
      <div>
        <strong>{listingLevelLabels[intent.level]} · {intent.title}</strong>
        <p>Elan təsdiqlənəndən sonra onu aktiv elanlarınızdan seçib reklamı ödənişlə başlada bilərsiniz.</p>
        {!!active.length && <select value="" aria-label={intent.title + " üçün aktiv elanı seçin"} onChange={event => {
          const listing = active.find(item => String(item.id) === event.currentTarget.value);
          if (listing) setSelection({ intent, listing });
        }}>
          <option value="" disabled>Bu səhifədən aktiv elan seçin</option>
          {active.map(item => <option key={item.id} value={item.id}>{item.title} · №{item.id} · {item.price}</option>)}
        </select>}
      </div>
      <button type="button" aria-label={intent.title + " üçün reklam xatırlatmasını sil"} onClick={() => dismiss(intent)}><X size={18}/></button>
    </div>)}
    {failed && <p role="alert">Xatırlatmanı brauzerdən silmək mümkün olmadı.</p>}
    {selection && <PromoteListingDialog listing={selection.listing} preferred={selection.intent.level}
      onClose={() => setSelection(undefined)} onPaid={() => { dismiss(selection.intent); onPaid(); }}/>}
  </>;
}
