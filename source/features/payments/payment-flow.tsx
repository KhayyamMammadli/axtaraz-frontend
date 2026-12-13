"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CircleAlert, CreditCard, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { confirmPayment, formatAzn, quotePayment, startPayment, type PaymentRequest, type PaymentStart, type PaymentTransaction } from "./api";
import styles from "./payment-flow.module.css";

/** What the warning modal shows before the server quote exists (a business which is created only after "Davam et") */
export type PaymentPreview = { itemTitle: string; serviceTitle: string; days: number; amountAzn: string; notice: string | null };

type Summary = PaymentPreview & { startsAt?: string; endsAt?: string; extends?: boolean };

type Stage = "notice" | "gateway" | "success";

/**
 * Every payment of the site goes through these three modals:
 *   1. warning (notice of the service / package, how much is paid, how long it stays valid) -> "Davam et"
 *   2. payment center (PashaPay; for now a modal which stands for the redirect and takes OK)
 *   3. animated OK with the exact payment data -> back to the page the payment was started from
 * The amount and the period always come from the server; the browser sends only ids.
 */
export function PaymentFlow({ request, prepare, preview, selection, returnUrl, onClose, onPaid }: {
  /** Known target: the server quote is loaded for the warning modal */
  request?: PaymentRequest;
  /** Target which has to be created first (new business): runs on "Davam et" and returns what to pay for */
  prepare?: () => Promise<PaymentRequest>;
  preview?: PaymentPreview;
  selection?: { title: string; contents: ReactNode };
  /** Page to come back to; the page the flow was opened on when not given */
  returnUrl?: string;
  /** Closed without a payment. prepared: the target was already created (the payment can be made later) */
  onClose: (prepared: boolean) => void;
  onPaid?: (transaction: PaymentTransaction) => void;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [stage, setStage] = useState<Stage>("notice");
  const [summary, setSummary] = useState<Summary | null>(preview ?? null);
  const [quotedRequest, setQuotedRequest] = useState("");
  const [loading, setLoading] = useState(!preview);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [prepared, setPrepared] = useState<PaymentRequest | null>(null);
  const [started, setStarted] = useState<PaymentStart | null>(null);
  const [paid, setPaid] = useState<PaymentTransaction | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);

  const requestKey = request ? JSON.stringify(request) : "";
  const review = selection && requestKey !== quotedRequest ? null : summary;
  const reviewingSelection = !!selection && stage === "notice";
  const canProceed = !!review && !loading && !pending;
  useEffect(() => {
    if (preview || !requestKey) return;
    const controller = new AbortController();
    setLoading(true); setError(""); setQuotedRequest("");
    quotePayment(JSON.parse(requestKey) as PaymentRequest, controller.signal).then(quote => {
      if (controller.signal.aborted) return;
      setSummary({ itemTitle: quote.item_title, serviceTitle: quote.service_title, days: quote.days, amountAzn: quote.amount_azn, notice: quote.notice, startsAt: quote.starts_at, endsAt: quote.ends_at, extends: quote.extends });
      setQuotedRequest(requestKey);
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Ödəniş məlumatı yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [preview, requestKey, attempt]);

  function close() {
    if (lock.current) return;
    if (paid) { finish(); return; }
    onClose(!!prepared);
  }

  /** "Davam et": the target is created when needed, then the payment is started with the server's own amount */
  async function proceed() {
    if (lock.current || !canProceed) return;
    lock.current = true; setPending(true); setError("");
    try {
      const target = prepared ?? request ?? (prepare ? await prepare() : null);
      if (!target) throw new Error("Ödəniş üçün məlumat çatışmır.");
      if (!request) setPrepared(target);
      const result = await startPayment(target, returnUrl || `${window.location.pathname}${window.location.search}`);
      setStarted(result);
      setSummary({ itemTitle: result.quote.item_title, serviceTitle: result.quote.service_title, days: result.quote.days, amountAzn: result.quote.amount_azn, notice: result.quote.notice, startsAt: result.quote.starts_at, endsAt: result.quote.ends_at, extends: result.quote.extends });
      if (result.gateway.mode === "redirect" && result.gateway.url) {
        // Real payment center: the customer pays there and comes back to return_url
        window.location.assign(result.gateway.url);
        return;
      }
      setStage("gateway");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Ödəniş başladılmadı.");
    } finally { lock.current = false; setPending(false); }
  }

  async function pay() {
    if (lock.current || !started) return;
    lock.current = true; setPending(true); setError("");
    try {
      const transaction = await confirmPayment(started.transaction.transaction_id);
      setPaid(transaction);
      setStage("success");
      onPaid?.(transaction);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Ödəniş təsdiqlənmədi.");
    } finally { lock.current = false; setPending(false); }
  }

  /** Back to the page the payment came from (the server keeps it on the transaction as a path of this site) */
  function finish() {
    const target = paid?.return_url || returnUrl || `${window.location.pathname}${window.location.search}`;
    onClose(true);
    router.replace(target);
    router.refresh();
  }

  const amount = summary ? `${formatAzn(summary.amountAzn)} AZN` : "";

  return <dialog ref={dialog} className={reviewingSelection ? `${styles.dialog} ${styles.selectionDialog}` : styles.dialog} aria-labelledby="payment-flow-title" aria-busy={pending || (loading && (!selection || !!request))}
    onCancel={event => { event.preventDefault(); close(); }}>
    {stage !== "success" && <button type="button" className={styles.close} onClick={close} disabled={pending} aria-label="Bağla"><X size={19}/></button>}

    {stage === "notice" && <>
      {!selection && <div className={`${styles.icon} ${styles.warn}`}><CircleAlert size={30}/></div>}
      <h2 id="payment-flow-title">{selection?.title ?? "Ödənişdən əvvəl diqqət"}</h2>
      {selection && <fieldset className={styles.selectionFields} aria-label="Elan reklamı seçimləri" disabled={pending}>{selection.contents}</fieldset>}
      {loading && (!selection || request) ? <LoadingSpinner label="Ödəniş məlumatı yüklənir"/> : review ? <>
        {review.notice && <p className={styles.notice}>{review.notice}</p>}
        {!selection && <dl className={styles.details}>
          <div><dt>Xidmət</dt><dd>{review.serviceTitle}</dd></div>
          <div><dt>Nə üçün</dt><dd>{review.itemTitle}</dd></div>
          <div><dt>Qüvvədə qalma müddəti</dt><dd>{review.days} gün</dd></div>
          {review.endsAt && <div><dt>{review.extends ? "Uzadılır, bitmə tarixi" : "Bitmə tarixi"}</dt><dd>{review.endsAt}</dd></div>}
          <div className={styles.total}><dt>Ödəniləcək məbləğ</dt><dd>{amount}</dd></div>
        </dl>}
        <p className={styles.hint}><CalendarClock size={14}/>Müddət ödəniş təsdiqləndiyi andan hesablanır{review.extends ? " və mövcud müddətin sonuna əlavə olunur" : ""}.</p>
      </> : null}
      {error && <p className={styles.error} role="alert">{error}{!review && request && <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button>}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={close} disabled={pending}>İmtina</button>
        <button type="button" className={styles.primary} onClick={() => void proceed()} disabled={!canProceed}>
          {pending ? "Gözləyin…" : selection ? `Ödənişə keç${review ? ` · ${amount}` : ""}` : "Davam et"}
        </button>
      </div>
    </>}

    {stage === "gateway" && started && <>
      <div className={`${styles.icon} ${styles.gateway}`}><CreditCard size={30}/></div>
      <h2 id="payment-flow-title">{started.transaction.payment_direction} ödəniş səhifəsi</h2>
      <p className={styles.redirect}><LockKeyhole size={14}/>Ödəniş mərkəzinə yönləndirildiniz. Ödənişi tamamlamaq üçün təsdiqləyin.</p>
      <dl className={styles.details}>
        <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{started.transaction.transaction_id}</dd></div>
        <div><dt>Xidmət</dt><dd>{started.transaction.service_title} · {started.transaction.days} gün</dd></div>
        <div className={styles.total}><dt>Məbləğ</dt><dd>{formatAzn(started.transaction.amount_azn)} {started.transaction.currency}</dd></div>
      </dl>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={close} disabled={pending}>Ləğv et</button>
        <button type="button" className={styles.primary} onClick={() => void pay()} disabled={pending}>{pending ? "Təsdiqlənir…" : "OK"}</button>
      </div>
    </>}

    {stage === "success" && paid && <>
      <div className={styles.success} aria-hidden="true">
        <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="M24 41.5 35.5 53 57 29"/></svg>
        <span/><span/><span/><span/><span/><span/>
      </div>
      <h2 id="payment-flow-title">Ödəniş uğurla tamamlandı</h2>
      <dl className={styles.details}>
        <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{paid.transaction_id}</dd></div>
        <div><dt>Ödəniş mərkəzi</dt><dd>{paid.payment_direction}</dd></div>
        <div><dt>Xidmət</dt><dd>{paid.service_title}</dd></div>
        <div><dt>Nə üçün</dt><dd>{paid.item_title}</dd></div>
        <div><dt>Müddət</dt><dd>{paid.days} gün</dd></div>
        {paid.starts_at && paid.ends_at && <div><dt>Qüvvədədir</dt><dd>{paid.starts_at} — {paid.ends_at}</dd></div>}
        {paid.paid_at && <div><dt>Ödəniş tarixi</dt><dd>{paid.paid_at}</dd></div>}
        <div className={styles.total}><dt>Ödənildi</dt><dd>{formatAzn(paid.amount_azn)} {paid.currency}</dd></div>
      </dl>
      <p className={styles.hint}><ShieldCheck size={14}/>Ödəniş “Xərclər” bölməsində qeyd olundu.</p>
      <div className={styles.actions}><button type="button" className={styles.primary} onClick={finish}>Tamam</button></div>
    </>}
  </dialog>;
}
