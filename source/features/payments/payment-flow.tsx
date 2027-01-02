"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AdCredit } from "./ad-credit";
import { PromotionRows } from "./promotion-rows";
import { CreditRows } from "./credit-rows";
import { simulationNotice } from "./simulation-status";
import { PaidBalance } from "./paid-balance";
import { rememberReview } from "./return-review";
import { Receipt } from "./receipt";
import { useRouter } from "next/navigation";
import { CalendarClock, CircleAlert, CreditCard, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { confirmPayment, formatAzn, loadPayment, PaymentRequestError, quotePayment, type PaymentRequest, type PaymentStart, type PaymentTransaction } from "./api";
import { useSession } from "@/features/auth/session";
import { beginPayment, paymentAttemptKey, unresolvedAttempt } from "./payment-attempt";
import { clearPaidIntent } from "../listings/promotion-intent";
import { promotionMoney } from "../listings/promotion-tariffs";
import { promotionDifference, checkedQuote, checkTransaction, extensionNotice, gatewayDestination, paymentPath, paymentTime } from "./payment-review";
import { useAccountDialog } from "@/features/account/use-account-dialog";
import styles from "./payment-flow.module.css";

/** What the warning modal shows before the server quote exists (a business awaiting confirmation) */
export type PaymentPreview = { itemTitle: string; serviceTitle: string; days: number; amountAzn: string; notice: string | null };

type Promo = { code: string; percent: number; originalAzn: string; discountAzn: string };

type Summary = PaymentPreview & { plan?: import("./api").PromotionPlan | null; startsAt?: string; endsAt?: string; extends?: boolean; currentEndsAt?: string; remainingDays?: number; totalDays?: number; overlaps?: string[]; blocked?: boolean; credit?: AdCredit; promo?: Promo };

/** Price without the code and the discount, as the server counted them */
function PromoRows({ promo, bundle }: { promo?: Promo; bundle?: boolean }) {
  if (!promo) return null;
  if (bundle) return <div><dt>Promokod</dt><dd>{promo.code} · tətbiq olundu</dd></div>;
  return <>
    <div><dt>Qiymət</dt><dd className={styles.oldPrice}>{formatAzn(promo.originalAzn)} AZN</dd></div>
    <div><dt>Promokod {promo.code}</dt><dd className={styles.discount}>−{formatAzn(promo.discountAzn)} AZN ({promo.percent}%)</dd></div>
  </>;
}

type Stage = "notice" | "gateway" | "success";

type PackageInfo = { remaining?: number; limit: number | null };

function Period({ review, packageInfo }: { review: Summary; packageInfo?: PackageInfo }) {
  return <>
    {packageInfo?.remaining != null && <div><dt>Cari elan qalığı</dt><dd>{packageInfo.remaining}</dd></div>}
    {packageInfo?.limit != null && <div><dt>Seçilmiş paketin limiti</dt><dd>{packageInfo.limit} elan</dd></div>}
    <PromotionRows plan={review.plan} credit={!!review.credit}/>
    {!review.plan && review.currentEndsAt && <div><dt>Aktiv xidmət bitir</dt><dd>{paymentTime(review.currentEndsAt)}</dd></div>}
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
  selection?: { title: string; contents: (plan?: Summary["plan"]) => ReactNode; estimate: number; days: number };
  /** Page to come back to; the page the flow was opened on when not given */
  returnUrl?: string;
  /** Closed without a payment. prepared: the target was already created (the payment can be made later) */
  onClose: (prepared: boolean) => void;
  onPaid?: (transaction: PaymentTransaction) => void;
}) {
  const router = useRouter();
  const { customer } = useSession();
  const dialog = useAccountDialog();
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
  /* Promo code: typed text, the code the quote was asked with, why the server refused it */
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoError, setPromoError] = useState("");
  const target = request && promoCode ? { ...request, promo_code: promoCode } : request;


  const requestKey = target ? JSON.stringify(target) : "";
  const review = stage === "notice" && !preview && (!requestKey || requestKey !== quotedRequest) ? null : summary;
  const creatingBusiness = Boolean(prepare && preview && !prepared && !request);
  // The listed price is the one without a promo code
  const priceChanged = review && listedPrice && Number(listedPrice) !== (review.credit ? review.credit.tariff / 100 : Number(review.promo?.originalAzn ?? review.amountAzn));
  const difference = selection && review ? promotionDifference(review, selection.estimate) : undefined;
  const durationMismatch = selection && review && review.days !== selection.days;
  const destination = started?.gateway.mode === "redirect"
    ? gatewayDestination(started.gateway.url, window.location.origin) : null;
  const reviewingSelection = !!selection && stage === "notice";
  const canProceed = !!review && !durationMismatch && !difference?.higher && !review.blocked && !loading && !pending && (!uncertain || reviewed);
  useEffect(() => {
    if (preview || !requestKey) return;
    const controller = new AbortController();
    setLoading(true); setError(""); setQuotedRequest(""); setUncertain(false); setReviewed(false);
    const target = JSON.parse(requestKey) as PaymentRequest;
    quotePayment(target, controller.signal).then(quote => {
      if (controller.signal.aborted) return;
      setSummary(checkedQuote(quote, target));
      setQuotedRequest(requestKey);
    }).catch(reason => {
      if (controller.signal.aborted) return;
      const message = reason instanceof Error ? reason.message : "Ödəniş məlumatı yüklənmədi.";
      // A refused promo code: its reason is shown under the field and the price is asked again without it
      if (target.promo_code && reason instanceof PaymentRequestError && reason.status === 422) {
        setPromoError(message);
        setPromoCode("");
        return;
      }
      setError(message);
    })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [preview, requestKey, attempt]);

  function close() {
    if (lock.current) return;
    if (paid) { finish(); return; }
    onClose(!!prepared);
  }

  /* The quote is asked again with the code (the effect above runs for the new request) */
  function applyPromo() {
    const code = promoInput.replace(/\s+/g, "").toUpperCase();
    setPromoError("");
    if (!code) return;
    if (code.length > 40 || !/^[A-Z0-9_-]+$/.test(code)) { setPromoError("Promokod düzgün deyil"); return; }
    setPromoCode(code);
  }

  function removePromo() {
    setPromoCode(""); setPromoInput(""); setPromoError("");
  }

  function complete(transaction: PaymentTransaction) {
    setPaid(transaction);
    setStage("success");
    if (customer?.id) clearPaidIntent(customer.id, transaction);
    onPaid?.(transaction);
  }

  async function proceed() {
    if (lock.current || !canProceed || !review) return;
    lock.current = true; setPending(true); setError("");
    let key = "";
    try {
      // The promo code goes with the request; the server checks it again when the payment starts
      const paying = prepared ?? target ?? (prepare ? await prepare() : null);
      if (!paying) throw new Error("Ödəniş üçün məlumat çatışmır.");
      if (!request) setPrepared(paying);
      const fallback = paying.purpose === "business_package" || paying.purpose === "business_chosen" ? "/account/businesses" : "/account/listings";
      const path = paymentPath(returnUrl || window.location.pathname + window.location.search, window.location.origin, fallback);
      key = paymentAttemptKey(paying, customer?.id ?? 0);
      const { result, review: finalReview } = await beginPayment(paying, path, key, reviewed);
      if (selection && (finalReview.days !== selection.days ||
          promotionDifference(finalReview, selection.estimate)?.higher ||
          Number(finalReview.amountAzn) > Number(review.amountAzn))) {
        throw new Error("Qiymət və ya müddət dəyişib. Ödənişi yenidən yoxlayın.");
      }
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
      {selection && <fieldset className={styles.selectionFields} aria-label="Elan reklamı seçimləri" disabled={pending}>{selection.contents(review?.plan)}</fieldset>}
      {loading && (!selection || request) ? <LoadingSpinner label="Ödəniş məlumatı yüklənir"/> : review ? <>
        {prepared && preview ? (
          <p className={styles.businessNotice} role="status">Biznes yaradılıb. Ödənişi «Bizneslərim» bölməsində də tamamlaya bilərsiniz.</p>
        ) : review.notice && <p className={creatingBusiness ? styles.businessNotice : styles.notice}>{review.notice}</p>}
        {durationMismatch ? <p className={styles.notice} role="alert">Xidmətin müddəti seçiminizə uyğun gəlmir. Ödəniş dayandırıldı.</p>
          : difference && (difference.higher || !review.plan?.saving) && selection && <p className={styles.notice} role="alert">
            Seçdiyiniz qiymət {promotionMoney(selection.estimate)}, serverin təsdiqlədiyi qiymət {promotionMoney(difference.confirmed)}.
            {difference.higher && " Daha yüksək məbləğ tutulmasın deyə ödəniş dayandırıldı."}
          </p>}
        {priceChanged && <p className={styles.notice} role="alert">Qiymət dəyişib. Əvvəl {formatAzn(listedPrice!)} AZN, indi {amount}.</p>}
        <dl className={styles.details}>
          {!selection && <>
          <div><dt>Xidmət</dt><dd>{review.serviceTitle}</dd></div>
          <div><dt>Nə üçün</dt><dd>{review.itemTitle}</dd></div>
          <div><dt>Qüvvədə qalma müddəti</dt><dd>{review.days} gün</dd></div>
          </>}
          <Period review={review} packageInfo={packageInfo}/>
          {review.credit ? <CreditRows credit={review.credit} saving={review.plan?.saving}/> : <PromoRows bundle={!!review.plan?.items} promo={review.promo}/>}
          <div className={styles.total}><dt>{review.credit ? "Əlavə ödəniş" : "Ödəniləcək məbləğ"}</dt><dd>{amount}</dd></div>
        </dl>
        {!review.plan?.queued && <p className={styles.hint}><CalendarClock size={14}/>Müddət ödəniş təsdiqləndiyi andan hesablanır{review.extends ? " və mövcud müddətin sonuna əlavə olunur" : ""}.</p>}
      </> : null}
      {request && !prepared && !review?.blocked && (review || promoError) && (review?.promo ? (
        <div className={styles.promoApplied} role="status">
          <span><b>{review.promo.code}</b> promokodu tətbiq edildi (−{review.promo.percent}%)</span>
          <button type="button" onClick={removePromo} disabled={pending || loading}>Ləğv et</button>
        </div>
      ) : (
        <form className={styles.promo} onSubmit={event => { event.preventDefault(); applyPromo(); }}>
          <input value={promoInput} onChange={event => { setPromoInput(event.target.value); setPromoError(""); }}
                 placeholder="Promokod" aria-label="Promokod" maxLength={40} autoComplete="off" disabled={pending || loading}/>
          <button type="submit" disabled={pending || loading || !promoInput.trim()}>Tətbiq et</button>
          {promoError && <p className={styles.promoError} role="alert">{promoError}</p>}
        </form>
      ))}
      {uncertain ? <div className={styles.error} role="alert">
        Əvvəlki sorğunun nəticəsi məlum deyil. <a href="/account/costs" target="_blank" rel="noreferrer">Xərcləri yoxla ↗</a>
        <label className={styles.retry}><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)}/>Ödənişin baş tutmadığını yoxladım</label>
      </div> : error && <p className={styles.error} role="alert">{error}{!review && request && <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button>}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={close} disabled={pending}>İmtina</button>
        <button type="button" className={styles.primary} onClick={() => void proceed()} disabled={!canProceed}>
          {pending ? "Gözləyin…" : priceChanged ? "Yeni qiymətlə davam et" : creatingBusiness ? "Biznesi yarat" : selection && !loading && canProceed ? "Davam et · " + amount : "Davam et"}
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
        {summary.credit ? <CreditRows credit={summary.credit} saving={summary.plan?.saving}/> : <PromoRows bundle={!!summary.plan?.items} promo={summary.promo}/>}
        <div className={styles.total}><dt>{summary.credit ? "Əlavə ödəniş" : "Yekun məbləğ"}</dt><dd>{amount}</dd></div>
      </dl>
      {destination && <p className={styles.hint}><LockKeyhole size={14}/>Ödənişdən sonra Axtar.az-a qayıdacaqsınız. Statusu «Xərclər» bölməsində yoxlaya bilərsiniz.</p>}
      {started.gateway.mode !== "modal" && !destination && <p role="alert" className={styles.error}>Ödəniş keçidi əlçatan deyil. <a href="/account/costs">Xərclərə bax</a></p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {started.gateway.mode === "modal" && !statusOnly && <p className={styles.simulationNote} role="note">{summary.credit && summary.credit.debit > 0 ? "Ödəniş reklam balansınızdan çıxılacaq." : simulationNotice}</p>}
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
        <PromotionRows plan={paid.promotion_plan} credit={!!summary?.credit}/>
        <CreditRows credit={summary?.credit} saving={paid.promotion_plan?.saving}/>
        {!summary?.credit && paid.promo_code && paid.discount_amount_azn && <div><dt>Promokod {paid.promo_code}</dt><dd className={styles.discount}>−{formatAzn(paid.discount_amount_azn)} AZN{paid.discount_percent && !paid.promotion_plan?.items ? ` (${paid.discount_percent}%)` : ""}</dd></div>}
        <div className={styles.total}><dt>{summary?.credit ? "Əlavə ödənildi" : "Ödənildi"}</dt><dd>{formatAzn(paid.amount_azn)} {paid.currency}</dd></div>
      </dl>
      {extensionWarning && <p role="alert" className={styles.error}>{extensionWarning}</p>}
      {paidTarget?.purpose === "business_package" && <PaidBalance businessId={paidTarget.ownership_id} packageId={paidTarget.package_id} expectedEnd={paid.ends_at}/>}
      <Receipt payment={paid}/>
      <p className={styles.hint}><ShieldCheck size={14}/>Ödəniş “Xərclər” bölməsində qeyd olundu.</p>
      <div className={styles.actions}><button type="button" className={styles.primary} onClick={finish}>Tamam</button></div>
    </>}
  </dialog>;
}
