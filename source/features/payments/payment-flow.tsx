"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { simulationNotice } from "./simulation-status";
import { PaidBalance } from "./paid-balance";
import { rememberReview } from "./return-review";
import { Receipt } from "./receipt";
import { useRouter } from "next/navigation";
import { CalendarClock, CircleAlert, CreditCard, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { confirmPayment, formatAzn, loadPayment, quotePayment, type PaymentRequest, type PaymentStart, type PaymentTransaction } from "./api";
import { useSession } from "@/features/auth/session";
import { beginPayment, paymentAttemptKey, unresolvedAttempt } from "./payment-attempt";
import { checkedQuote, checkTransaction, extensionNotice, gatewayDestination, paymentPath, paymentTime } from "./payment-review";
import styles from "./payment-flow.module.css";

/** What the warning modal shows before the server quote exists (a business awaiting confirmation) */
export type PaymentPreview = { itemTitle: string; serviceTitle: string; days: number; amountAzn: string; notice: string | null };

type Summary = PaymentPreview & { startsAt?: string; endsAt?: string; extends?: boolean; currentEndsAt?: string; remainingDays?: number; totalDays?: number; overlaps?: string[]; blocked?: boolean };

type Stage = "notice" | "gateway" | "success";

type PackageInfo = { remaining?: number; limit: number | null };

function Period({ review, packageInfo }: { review: Summary; packageInfo?: PackageInfo }) {
  return <>
    {packageInfo?.remaining != null && <div><dt>Cari elan qalığı</dt><dd>{packageInfo.remaining}</dd></div>}
    {packageInfo?.limit != null && <div><dt>Seçilmiş paketin limiti</dt><dd>{packageInfo.limit} elan</dd></div>}
    {review.currentEndsAt && <div><dt>Aktiv xidmət bitir</dt><dd>{paymentTime(review.currentEndsAt)}</dd></div>}
    {review.remainingDays != null && <div><dt>Qalıq müddət</dt><dd>{review.remainingDays} gün</dd></div>}
    {!!review.overlaps?.length && <div><dt>Artıq aktivdir</dt><dd>{review.overlaps.join(", ")}</dd></div>}
    {review.blocked && <div role="alert"><dt>Ödəniş dayandırıldı</dt><dd>Aktiv xidməti yenidən almaq mümkün deyil.</dd></div>}
    {review.extends && <div><dt>Əlavə müddət</dt><dd>+{review.days} gün</dd></div>}
    {review.totalDays != null && <div><dt>Uzatmadan sonra</dt><dd>{review.totalDays} gün</dd></div>}
    {review.startsAt && <div><dt>{review.extends ? "Uzatma başlayır" : "Başlayır"}</dt><dd>{paymentTime(review.startsAt)}</dd></div>}
    {review.endsAt && <div><dt>{review.extends ? "Yeni bitmə vaxtı" : "Bitir"}</dt><dd>{paymentTime(review.endsAt)}</dd></div>}
  </>;
}

export function PaymentFlow({ request, packageInfo, prepare, preview, listedPrice, selection, returnUrl, onClose, onPaid }: {
  /** Known target: the server quote is loaded for the warning modal */
  request?: PaymentRequest;
  packageInfo?: PackageInfo;
  /** Target which has to be created first (new business): runs on confirmation and returns what to pay for */
  prepare?: () => Promise<PaymentRequest>;
  preview?: PaymentPreview;
  listedPrice?: string;
  selection?: { title: string; contents: ReactNode };
  /** Page to come back to; the page the flow was opened on when not given */
  returnUrl?: string;
  /** Closed without a payment. prepared: the target was already created (the payment can be made later) */
  onClose: (prepared: boolean) => void;
  onPaid?: (transaction: PaymentTransaction) => void;
}) {
  const router = useRouter();
  const { customer } = useSession();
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
  const [previousPrice, setPreviousPrice] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [statusOnly, setStatusOnly] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);

  const requestKey = request ? JSON.stringify(request) : "";
  const review = stage === "notice" && !preview && (!requestKey || requestKey !== quotedRequest) ? null : summary;
  const creatingBusiness = Boolean(prepare && preview && !prepared && !request);
  const priceChanged = review && listedPrice && Number(listedPrice) !== Number(review.amountAzn);
  const destination = started?.gateway.mode === "redirect"
    ? gatewayDestination(started.gateway.url, window.location.origin) : null;
  const reviewingSelection = !!selection && stage === "notice";
  const canProceed = !!review && !review.blocked && !loading && !pending && (!uncertain || reviewed);
  useEffect(() => {
    if (preview || !requestKey) return;
    const controller = new AbortController();
    setLoading(true); setError(""); setQuotedRequest(""); setUncertain(false); setReviewed(false);
    const target = JSON.parse(requestKey) as PaymentRequest;
    quotePayment(target, controller.signal).then(quote => {
      if (controller.signal.aborted) return;
      setSummary(checkedQuote(quote, target.purpose));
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

  function complete(transaction: PaymentTransaction) {
    setPaid(transaction);
    setStage("success");
    onPaid?.(transaction);
  }

  async function proceed() {
    if (lock.current || !canProceed || !review) return;
    lock.current = true; setPending(true); setError("");
    let key = "";
    try {
      const target = prepared ?? request ?? (prepare ? await prepare() : null);
      if (!target) throw new Error("Ödəniş üçün məlumat çatışmır.");
      if (!request) setPrepared(target);
      const fallback = target.purpose === "business_package" || target.purpose === "business_chosen" ? "/account/businesses" : "/account/listings";
      const path = paymentPath(returnUrl || window.location.pathname + window.location.search, window.location.origin, fallback);
      key = paymentAttemptKey(target, customer?.id ?? 0);
      const { result, review: finalReview } = await beginPayment(target, path, key, reviewed);
      setSummary(finalReview);
      if (result.transaction.status === "paid") {
        complete(result.transaction);
        return;
      }
      if (result.transaction.status !== "pending") throw new Error("Ödəniş aktiv deyil. Statusu «Xərclər» bölməsində yoxlayın.");
      setPreviousPrice(Number(review.amountAzn) !== Number(finalReview.amountAzn) ? review.amountAzn : "");
      setStarted(result);
      setStage("gateway");
      dialog.current?.scrollTo(0, 0);
    } catch (reason) {
      setUncertain(!!key && !!unresolvedAttempt(key));
      setReviewed(false);
      setError(reason instanceof Error ? reason.message : "Ödəniş başladılmadı.");
    } finally { lock.current = false; setPending(false); }
  }

  async function pay() {
    if (lock.current || !started || summary?.blocked) return;
    lock.current = true; setPending(true); setError("");
    let leaving = false;
    try {
      if (started.gateway.mode === "redirect") {
        if (!destination) throw new Error("Ödəniş ünvanı etibarlı deyil.");
        rememberReview(customer?.id, prepared ?? request, started);
        window.location.assign(destination.href);
        leaving = true;
        return;
      }
      const id = started.transaction.transaction_id;
      // After an uncertain confirmation, only read the original operation. Never create another charge.
      setStatusOnly(true);
      const transaction = statusOnly ? await loadPayment(id) : await confirmPayment(id);
      checkTransaction(transaction, started);
      if (transaction.status !== "paid") {
        setError(transaction.status === "pending"
          ? "Ödəniş hələ təsdiqlənməyib. Statusu yenidən yoxlaya bilərsiniz."
          : "Ödəniş tamamlanmayıb. Statusu «Xərclər» bölməsində yoxlayın.");
        return;
      }
      complete(transaction);
    } catch {
      setError("Ödəniş təsdiqlənmədi. Yenidən ödəmədən statusu yoxlayın.");
    } finally {
      if (!leaving) { lock.current = false; setPending(false); }
    }
  }

  function finish() {
    const fallback = paid?.purpose === "business_package" || paid?.purpose === "business_chosen" ? "/account/businesses" : "/account/listings";
    const path = paymentPath(paid?.return_url || returnUrl || window.location.pathname + window.location.search, window.location.origin, fallback);
    onClose(true);
    router.replace(path);
    router.refresh();
  }

  const extensionWarning = paid && summary?.extends && summary.endsAt ? extensionNotice(summary.endsAt, paid.ends_at) : undefined;
  const paidTarget = prepared ?? request;
  const amount = summary ? `${formatAzn(summary.amountAzn)} AZN` : "";

  return <dialog ref={dialog} className={reviewingSelection ? `${styles.dialog} ${styles.selectionDialog}` : styles.dialog} aria-labelledby="payment-flow-title" aria-busy={pending || (loading && (!selection || !!request))}
    onCancel={event => { event.preventDefault(); close(); }}>
    {stage !== "success" && <button type="button" className={styles.close} onClick={close} disabled={pending} aria-label="Bağla"><X size={19}/></button>}

    {stage === "notice" && <>
      {!selection && <div className={`${styles.icon} ${styles.warn}`}><CircleAlert size={30}/></div>}
      <h2 id="payment-flow-title">{selection?.title ?? (creatingBusiness ? "Biznes məlumatlarını yoxlayın" : "Ödənişdən əvvəl diqqət")}</h2>
      {selection && <fieldset className={styles.selectionFields} aria-label="Elan reklamı seçimləri" disabled={pending}>{selection.contents}</fieldset>}
      {loading && (!selection || request) ? <LoadingSpinner label="Ödəniş məlumatı yüklənir"/> : review ? <>
        {prepared && preview ? (
          <p className={styles.businessNotice} role="status">Biznes yaradılıb. Ödənişi «Bizneslərim» bölməsində də tamamlaya bilərsiniz.</p>
        ) : review.notice && <p className={creatingBusiness ? styles.businessNotice : styles.notice}>{review.notice}</p>}
        {priceChanged && <p className={styles.notice} role="alert">Qiymət dəyişib. Əvvəl {formatAzn(listedPrice!)} AZN, indi {amount}.</p>}
        <dl className={styles.details}>
          {!selection && <>
          <div><dt>Xidmət</dt><dd>{review.serviceTitle}</dd></div>
          <div><dt>Nə üçün</dt><dd>{review.itemTitle}</dd></div>
          <div><dt>Qüvvədə qalma müddəti</dt><dd>{review.days} gün</dd></div>
          </>}
          <Period review={review} packageInfo={packageInfo}/>
          <div className={styles.total}><dt>Ödəniləcək məbləğ</dt><dd>{amount}</dd></div>
        </dl>
        <p className={styles.hint}><CalendarClock size={14}/>Müddət ödəniş təsdiqləndiyi andan hesablanır{review.extends ? " və mövcud müddətin sonuna əlavə olunur" : ""}.</p>
      </> : null}
      {uncertain ? <div className={styles.error} role="alert">
        Əvvəlki sorğunun nəticəsi məlum deyil. <a href="/account/costs" target="_blank" rel="noreferrer">Xərcləri yoxla ↗</a>
        <label className={styles.retry}><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)}/>Ödənişin baş tutmadığını yoxladım</label>
      </div> : error && <p className={styles.error} role="alert">{error}{!review && request && <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button>}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={close} disabled={pending}>İmtina</button>
        <button type="button" className={styles.primary} onClick={() => void proceed()} disabled={!canProceed}>
          {pending ? "Gözləyin…" : priceChanged ? "Yeni qiymətlə davam et" : creatingBusiness ? "Biznesi yarat" : "Davam et"}
        </button>
      </div>
    </>}

    {stage === "gateway" && started && summary && <>
      <div className={`${styles.icon} ${styles.gateway}`}><CreditCard size={30}/></div>
      <h2 id="payment-flow-title">Ödənişi yoxlayın</h2>
      {previousPrice && <p className={styles.notice} role="alert">Məbləğ dəyişib. Əvvəl {formatAzn(previousPrice)} AZN, indi {amount}. Davam etmək üçün yeni məbləği təsdiqləyin.</p>}
      <dl className={styles.details}>
        <div><dt>Ödəniş mərkəzi</dt><dd>{started.transaction.payment_direction || destination?.hostname || "Axtar.az"}</dd></div>
        {destination && <div><dt>Keçid</dt><dd>{destination.host}</dd></div>}
        <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{started.transaction.transaction_id}</dd></div>
        <div><dt>Xidmət</dt><dd>{summary.serviceTitle} · {summary.days} gün</dd></div>
        <div><dt>Nə üçün</dt><dd>{summary.itemTitle}</dd></div>
        <Period review={summary} packageInfo={packageInfo}/>
        <div className={styles.total}><dt>Yekun məbləğ</dt><dd>{amount}</dd></div>
      </dl>
      {destination && <p className={styles.hint}><LockKeyhole size={14}/>Ödənişdən sonra Axtar.az-a qayıdacaqsınız. Statusu «Xərclər» bölməsində yoxlaya bilərsiniz.</p>}
      {started.gateway.mode !== "modal" && !destination && <p role="alert" className={styles.error}>Ödəniş keçidi əlçatan deyil. <a href="/account/costs">Xərclərə bax</a></p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {started.gateway.mode === "modal" && !statusOnly && <p className={styles.simulationNote} role="note">{simulationNotice}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={close} disabled={pending}>Bağla</button>
        <button type="button" className={styles.primary} onClick={() => void pay()} disabled={pending || summary.blocked || (started.gateway.mode !== "modal" && !destination)}>
          {pending ? "Gözləyin…" : statusOnly ? "Statusu yoxla" : destination ? `Ödənişə keç · ${amount}` : `Təsdiqlə · ${amount}`}
        </button>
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
        {paid.starts_at && paid.ends_at && <div><dt>Qüvvədədir</dt><dd>{paymentTime(paid.starts_at)} — {paymentTime(paid.ends_at)}</dd></div>}
        {!paid.starts_at && paid.ends_at && <div><dt>Bitmə vaxtı</dt><dd>{paymentTime(paid.ends_at)}</dd></div>}
        {paid.paid_at && <div><dt>Ödəniş tarixi</dt><dd>{paymentTime(paid.paid_at)}</dd></div>}
        <div className={styles.total}><dt>Ödənildi</dt><dd>{formatAzn(paid.amount_azn)} {paid.currency}</dd></div>
      </dl>
      {extensionWarning && <p role="alert" className={styles.error}>{extensionWarning}</p>}
      {paidTarget?.purpose === "business_package" && <PaidBalance businessId={paidTarget.ownership_id} packageId={paidTarget.package_id} expectedEnd={paid.ends_at}/>}
      <Receipt payment={paid}/>
      <p className={styles.hint}><ShieldCheck size={14}/>Ödəniş “Xərclər” bölməsində qeyd olundu.</p>
      <div className={styles.actions}><button type="button" className={styles.primary} onClick={finish}>Tamam</button></div>
    </>}
  </dialog>;
}
