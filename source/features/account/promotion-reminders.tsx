import { useEffect, useState } from "react";
import { ArrowUp, X } from "lucide-react";
import type { Listing } from "../listings/data";
import { selectedServices, choiceLabel } from "../listings/promotion-tariffs";
import { ListingLevelIcon } from "../listings/listing-level-icon";
import { matchesReminder, readIntents, updateIntent, type PromotionIntent } from "../listings/promotion-intent";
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
    window.addEventListener("axtar:promotion-change", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("axtar:promotion-change", refresh);
    };
  }, [owner]);

  function dismiss(intent: PromotionIntent) {
    setFailed(!updateIntent(owner, intent.key));
    setRows(current => current.filter(item => item.key !== intent.key));
  }

  return <>
    {rows.map(intent => {
      const [first] = selectedServices(intent.level);
      const eligible = active.filter(item => matchesReminder(intent, item));
      const match = intent.productId ? eligible[0] : undefined;
      return <div className={styles.reminder} key={intent.key}>
      <span aria-hidden="true">{first === "bump" ? <ArrowUp size={19}/> : <ListingLevelIcon level={first}/>}</span>
      <div>
        <strong>{choiceLabel(intent.level)}{intent.days && ` · ${intent.days} gün`} · {intent.title}</strong>
        {match ? <>
          <p>Elan №{intent.productId} aktivdir. Məbləği yoxlayıb reklamı başladın.</p>
          <button type="button" className={styles.continuePayment} onClick={() => setSelection({ intent, listing: match })}>
            Ödənişə keç
          </button>
        </> : <p>{intent.productId
          ? "Elan təsdiqlənəndən sonra «Aktiv» bölməsində ödənişə keçə bilərsiniz."
          : "Elan təsdiqlənəndən sonra onu aktiv elanlarınızdan seçib reklamı başlada bilərsiniz."}</p>}
        {!intent.productId && !!eligible.length && <select value="" aria-label={intent.title + " üçün aktiv elanı seçin"} onChange={event => {
          const listing = eligible.find(item => String(item.id) === event.currentTarget.value);
          if (listing) setSelection({ intent, listing });
        }}>
          <option value="" disabled>Bu səhifədən aktiv elan seçin</option>
          {eligible.map(item => <option key={item.id} value={item.id}>{item.title} · №{item.id} · {item.price}</option>)}
        </select>}
      </div>
      <button type="button" aria-label={intent.title + " üçün reklam xatırlatmasını sil"} onClick={() => dismiss(intent)}><X size={18}/></button>
    </div>; })}
    {failed && <p role="alert">Xatırlatmanı brauzerdən silmək mümkün olmadı.</p>}
    {selection && <PromoteListingDialog listing={selection.listing} preferred={selection.intent.level} preferredDays={selection.intent.days}
      onClose={() => setSelection(undefined)} onPaid={() => { dismiss(selection.intent); onPaid(); }}/>}
  </>;
}
