"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Clock3, ShieldCheck } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { formatAzn, loadPayment, PAYMENT_RETURN_PARAM, type PaymentTransaction } from "./api";
import { paymentEvent } from "./simulation-status";
import { Receipt } from "./receipt";
import { extensionNotice, paymentTime } from "./payment-review";
import { PromotionRows } from "./promotion-rows";
import { CreditRows } from "./credit-rows";
import { checkedCredit } from "./ad-credit";
import { PaidBalance } from "./paid-balance";
import { returnedReview, forgetReview } from "./return-review";
import { clearPaidIntent } from "../listings/promotion-intent";
import { useSession } from "@/features/auth/session";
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
  cancelled: "Ödəniş mərkəzi əməliyyatı ləğv edilmiş kimi göstərir.",
  failed: "Ödəniş mərkəzi əməliyyatı təsdiqləmədi. Yenidən cəhd etməzdən əvvəl statusu yoxlayın.",
  expired: "Ödəniş vaxtında tamamlanmadı. Yenidən cəhd etməzdən əvvəl statusu yoxlayın.",
};

/**
 * Status of the transaction the customer came back with from the payment center (?payment=<id> on ANY page of the
 * site: the page the payment was started from). Mounted once in the root layout.
 */
export function PaymentReturn() {
  const { customer, loading, error: sessionError } = useSession();
  const customerId = !loading && !sessionError ? customer?.id : undefined;
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const transactionId = params.get(PAYMENT_RETURN_PARAM) ?? "";
  const [checks, setChecks] = useState(0);
  const [shown, setShown] = useState("");
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  // The id whose status is loading / shown. The request is NOT tied to the effect: removing the parameter from the
  // address re-runs the effect, and a cleanup abort there would leave the modal loading forever.
  useEffect(() => {
    if (customerId && transaction) clearPaidIntent(customerId, transaction);
  }, [customerId, transaction]);

  const current = useRef("");
  const read = useCallback((id: string) => {
    setError("");
    loadPayment(id).then(data => {
      if (current.current !== id) return;
      if (data?.transaction_id !== id) throw new Error("Ödəniş nömrəsi təsdiqlənmədi.");
      checkedCredit(data.ad_credit, data.amount, data.amount_azn);
      setTransaction(data);
      if (data.status === "paid") router.refresh();
    }).catch(reason => {
      if (current.current === id) setError(reason instanceof Error ? reason.message : "Ödəniş məlumatı yüklənmədi.");
    });
  }, [router]);
  useEffect(() => {
    if (!/^[A-Za-z0-9]{10,64}$/.test(transactionId) || transactionId === current.current) return;
    const id = transactionId;
    current.current = id;
    setChecks(0); setShown(id); setTransaction(null); setError("");
    // The parameter leaves the address at once: a reload or a shared link does not show the modal again
    // (through the router: a bare history.replaceState is put back by the next router refresh)
    const url = new URL(window.location.href);
    url.searchParams.delete(PAYMENT_RETURN_PARAM);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
    read(id);
  }, [transactionId, router, pathname, read]);

  // "" nothing came back yet, "-" the modal was closed, otherwise the transaction being shown
  const open = !!shown && shown !== "-";
  useEffect(() => {
    if (!shown || shown === "-") return;
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, [shown]);

  useEffect(() => {
    if (transaction?.status !== "pending" || checks >= 3 || !open) return;
    const controller = new AbortController();
    const id = transaction.transaction_id;
    const timer = window.setTimeout(async () => {
      try {
        const next = await loadPayment(id, controller.signal);
        if (controller.signal.aborted || current.current !== id || next?.transaction_id !== id) return;
        setTransaction(next);
        if (next.status === "paid") router.refresh();
      } catch { /* A failed read is not an unsuccessful payment. */ }
      finally { if (!controller.signal.aborted) setChecks(n => n + 1); }
    }, 5000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [transaction, checks, open, router]);

  function close() {
    if (transaction) forgetReview(customerId, transaction);
    current.current = "";
    setShown("-");
    setTransaction(null);
    setError("");
  }

  if (!open) return null;
  const status = transaction?.status ?? "";
  const paid = status === "paid";
  const review = transaction && returnedReview(customerId, transaction);
  const extensionWarning = transaction && review?.end ? extensionNotice(review.end, transaction.ends_at) : undefined;
  const event = transaction ? paymentEvent(transaction) : null;

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="payment-return-title" aria-busy={!transaction && !error}
    onCancel={event => { event.preventDefault(); close(); }}>
    {!transaction && !error && <><h2 id="payment-return-title">Ödəniş yoxlanılır</h2><LoadingSpinner label="Ödəniş statusu yüklənir"/></>}

    {error && <>
      <div className={styles.failure} aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M28 28 52 52M52 28 28 52"/></svg></div>
      <h2 id="payment-return-title">Ödəniş statusu alınmadı</h2>
      <p className={styles.error} role="alert">{error}</p>
      <p className={styles.mono}>{shown}</p>
      <button type="button" onClick={() => read(shown)}>Statusu yenidən yoxla</button>
    </>}

    {transaction && <>
      {paid ? <div className={styles.success} aria-hidden="true">
        <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M24 41.5 35.5 53 57 29"/></svg>
        <span/><span/><span/><span/><span/><span/>
      </div> : status === "pending" ? <div className={`${styles.icon} ${styles.warn}`}><Clock3 size={30}/></div>
        : <div className={styles.failure} aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M28 28 52 52M52 28 28 52"/></svg></div>}
      <h2 id="payment-return-title">{TITLES[status] ?? "Ödəniş statusu"}</h2>
      {!paid && (event?.reason || HINTS[status]) && <p className={styles.statusHint}>{event?.reason || HINTS[status]}</p>}
      <dl className={styles.details}>
        <div><dt>Status</dt><dd><span className={`${styles.status} ${paid ? styles.statusPaid : status === "pending" ? styles.statusPending : styles.statusFailed}`}>{TITLES[status]?.replace("Ödəniş ", "").replace("Ödənişin ", "") ?? status}</span></dd></div>
        <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{transaction.transaction_id}</dd></div>
        <div><dt>Ödəniş mərkəzi</dt><dd>{transaction.payment_direction}</dd></div>
        {transaction.reference && <div><dt>Bank referansı</dt><dd className={styles.mono}>{transaction.reference}</dd></div>}
        <div><dt>Xidmət</dt><dd>{transaction.service_title} · {transaction.days} gün</dd></div>
        <div><dt>Nə üçün</dt><dd>{transaction.item_title}</dd></div>
        {paid && transaction.starts_at && transaction.ends_at && <div><dt>Qüvvədədir</dt><dd>{paymentTime(transaction.starts_at)} — {paymentTime(transaction.ends_at)}</dd></div>}
        {paid && !transaction.starts_at && transaction.ends_at && <div><dt>Bitmə vaxtı</dt><dd>{paymentTime(transaction.ends_at)}</dd></div>}
        {event?.time && <div><dt>{paid ? "Ödəniş tarixi" : "Statusun dəyişmə vaxtı"}</dt><dd>{event.time}</dd></div>}
        {paid && <PromotionRows plan={transaction.promotion_plan} credit={!!transaction.ad_credit}/>}
        {paid && <CreditRows credit={transaction.ad_credit ?? undefined} saving={transaction.promotion_plan?.saving}/>}
        <div className={styles.total}><dt>{paid ? transaction.ad_credit ? "Əlavə ödənildi" : "Ödənildi" : "Məbləğ"}</dt><dd>{formatAzn(transaction.amount_azn)} {transaction.currency}</dd></div>
      </dl>
      {extensionWarning && <p role="alert" className={styles.error}>{extensionWarning}</p>}
      {review?.plan && <PaidBalance key={transaction.transaction_id} {...review.plan} expectedEnd={transaction.ends_at}/>}
      <Receipt payment={transaction}/>
      {status === "pending" && (checks < 3
        ? <p className={styles.statusHint}>Növbəti yoxlama 5 saniyə sonra.</p>
        : <button type="button" onClick={() => setChecks(0)}>Yenidən yoxla</button>)}
      {paid && <p className={styles.hint}><ShieldCheck size={14}/>Ödəniş “Xərclər” bölməsində qeyd olundu.</p>}
    </>}

    {(transaction || error) && <div className={styles.actions}>
      {transaction && !paid && <button type="button" onClick={() => { close(); router.push("/account/costs"); }}>Xərclərə bax</button>}
      <button type="button" className={styles.primary} onClick={close}>Tamam</button>
    </div>}
  </dialog>;
}
