"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Clock3, ShieldCheck } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { formatAzn, loadPayment, PAYMENT_RETURN_PARAM, type PaymentTransaction } from "./api";
import styles from "./payment-flow.module.css";

const TITLES: Record<string, string> = {
  paid: "Ödəniş uğurla tamamlandı",
  pending: "Ödəniş gözlənilir",
  cancelled: "Ödəniş ləğv edildi",
  failed: "Ödəniş alınmadı",
  expired: "Ödənişin vaxtı bitdi",
};

const HINTS: Record<string, string> = {
  pending: "Ödəniş hələ təsdiqlənməyib. Bir az sonra “Xərclər” bölməsindən yoxlayın.",
  cancelled: "Ödəniş mərkəzindən ödəniş etmədən qayıtdınız. Hesabınızdan pul çıxılmayıb.",
  failed: "Ödəniş mərkəzi ödənişi təsdiqləmədi. Hesabınızdan pul çıxılmayıb, yenidən cəhd edə bilərsiniz.",
  expired: "Ödəniş vaxtında tamamlanmadı. Hesabınızdan pul çıxılmayıb, yenidən cəhd edə bilərsiniz.",
};

/**
 * Status of the transaction the customer came back with from the payment center (?payment=<id> on ANY page of the
 * site: the page the payment was started from). Mounted once in the root layout.
 */
export function PaymentReturn() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const transactionId = params.get(PAYMENT_RETURN_PARAM) ?? "";
  const [shown, setShown] = useState("");
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  // The id whose status is loading / shown. The request is NOT tied to the effect: removing the parameter from the
  // address re-runs the effect, and a cleanup abort there would leave the modal loading forever.
  const current = useRef("");
  useEffect(() => {
    if (!/^[A-Za-z0-9]{10,64}$/.test(transactionId) || transactionId === current.current) return;
    const id = transactionId;
    current.current = id;
    setShown(id); setTransaction(null); setError("");
    // The parameter leaves the address at once: a reload or a shared link does not show the modal again
    // (through the router: a bare history.replaceState is put back by the next router refresh)
    const url = new URL(window.location.href);
    url.searchParams.delete(PAYMENT_RETURN_PARAM);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
    loadPayment(id).then(data => {
      if (current.current !== id) return;
      setTransaction(data);
      // The page under the modal gets the new state (VIP badge, package status ...)
      if (data.status === "paid") router.refresh();
    }).catch(reason => { if (current.current === id) setError(reason instanceof Error ? reason.message : "Ödəniş məlumatı yüklənmədi."); });
  }, [transactionId, router, pathname]);

  // "" nothing came back yet, "-" the modal was closed, otherwise the transaction being shown
  const open = !!shown && shown !== "-";
  useEffect(() => {
    if (!shown || shown === "-") return;
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, [shown]);

  function close() { current.current = ""; setShown("-"); setTransaction(null); setError(""); }

  if (!open) return null;
  const status = transaction?.status ?? "";
  const paid = status === "paid";

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="payment-return-title" aria-busy={!transaction && !error}
    onCancel={event => { event.preventDefault(); close(); }}>
    {!transaction && !error && <><h2 id="payment-return-title">Ödəniş yoxlanılır</h2><LoadingSpinner label="Ödəniş statusu yüklənir"/></>}

    {error && <>
      <div className={styles.failure} aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M28 28 52 52M52 28 28 52"/></svg></div>
      <h2 id="payment-return-title">Ödəniş statusu alınmadı</h2>
      <p className={styles.error} role="alert">{error}</p>
    </>}

    {transaction && <>
      {paid ? <div className={styles.success} aria-hidden="true">
        <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M24 41.5 35.5 53 57 29"/></svg>
        <span/><span/><span/><span/><span/><span/>
      </div> : status === "pending" ? <div className={`${styles.icon} ${styles.warn}`}><Clock3 size={30}/></div>
        : <div className={styles.failure} aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M28 28 52 52M52 28 28 52"/></svg></div>}
      <h2 id="payment-return-title">{TITLES[status] ?? "Ödəniş statusu"}</h2>
      {!paid && HINTS[status] && <p className={styles.statusHint}>{HINTS[status]}</p>}
      <dl className={styles.details}>
        <div><dt>Status</dt><dd><span className={`${styles.status} ${paid ? styles.statusPaid : status === "pending" ? styles.statusPending : styles.statusFailed}`}>{TITLES[status]?.replace("Ödəniş ", "").replace("Ödənişin ", "") ?? status}</span></dd></div>
        <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{transaction.transaction_id}</dd></div>
        <div><dt>Ödəniş mərkəzi</dt><dd>{transaction.payment_direction}</dd></div>
        {transaction.reference && <div><dt>Bank referansı</dt><dd className={styles.mono}>{transaction.reference}</dd></div>}
        <div><dt>Xidmət</dt><dd>{transaction.service_title} · {transaction.days} gün</dd></div>
        <div><dt>Nə üçün</dt><dd>{transaction.item_title}</dd></div>
        {paid && transaction.starts_at && transaction.ends_at && <div><dt>Qüvvədədir</dt><dd>{transaction.starts_at} — {transaction.ends_at}</dd></div>}
        {paid && transaction.paid_at && <div><dt>Ödəniş tarixi</dt><dd>{transaction.paid_at}</dd></div>}
        <div className={styles.total}><dt>{paid ? "Ödənildi" : "Məbləğ"}</dt><dd>{formatAzn(transaction.amount_azn)} {transaction.currency}</dd></div>
      </dl>
      {paid && <p className={styles.hint}><ShieldCheck size={14}/>Ödəniş “Xərclər” bölməsində qeyd olundu.</p>}
    </>}

    {(transaction || error) && <div className={styles.actions}>
      {transaction && !paid && <button type="button" onClick={() => { close(); router.push("/account/costs"); }}>Xərclərə bax</button>}
      <button type="button" className={styles.primary} onClick={close}>Tamam</button>
    </div>}
  </dialog>;
}
