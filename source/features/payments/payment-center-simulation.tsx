"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, FlaskConical, LockKeyhole, ShieldCheck } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { cancelPayment, confirmPayment, formatAzn, loadPayment, paymentReturnHref, type PaymentTransaction } from "./api";
import styles from "./payment-center-simulation.module.css";

/**
 * Stand-in of the payment center page (test mode). No card data is asked: the real center collects it on its own
 * page. "Ödə" confirms the transaction on the server, "Ləğv et" closes it; both send the customer back to the page
 * the payment started from, where the status is shown.
 */
export function PaymentCenterSimulation({ transactionId, token }: { transactionId: string; token: string }) {
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState(transactionId ? "" : "Ödəniş tapılmadı.");
  const [stage, setStage] = useState<"idle" | "processing" | "leaving">("idle");
  const lock = useRef(false);

  useEffect(() => {
    if (!transactionId) return;
    const controller = new AbortController();
    loadPayment(transactionId, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      // A payment already closed (paid / cancelled / expired) is not paid again: straight back with its status
      if (data.status !== "pending") { window.location.replace(paymentReturnHref(data)); return; }
      setTransaction(data);
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Ödəniş məlumatı yüklənmədi."); });
    return () => controller.abort();
  }, [transactionId]);

  async function pay() {
    if (lock.current || !transaction) return;
    lock.current = true; setStage("processing"); setError("");
    try {
      // A short pause so the step reads like a real authorization
      await new Promise(resolve => window.setTimeout(resolve, 1400));
      const result = await confirmPayment(transaction.transaction_id).catch(() => null);
      setStage("leaving");
      window.location.replace(paymentReturnHref(result ?? transaction));
    } catch (reason) {
      lock.current = false; setStage("idle");
      setError(reason instanceof Error ? reason.message : "Ödəniş təsdiqlənmədi.");
    }
  }

  async function cancel() {
    if (lock.current || !transaction) return;
    lock.current = true; setStage("leaving");
    const result = await cancelPayment(transaction.transaction_id).catch(() => null);
    window.location.replace(paymentReturnHref(result ?? transaction));
  }

  return <div className={styles.screen}>
    <div className={styles.testBanner} role="note"><FlaskConical size={15}/>Test rejimi: ödəniş mərkəzi hələ qoşulmayıb, real pul çıxılmır.</div>
    <section className={styles.card} aria-busy={stage !== "idle"}>
      <header className={styles.head}>
        <span className={styles.logo}><CreditCard size={22}/></span>
        <div><strong>{transaction?.payment_direction ?? "Ödəniş mərkəzi"}</strong><small>Təhlükəsiz ödəniş səhifəsi</small></div>
        <LockKeyhole size={18} className={styles.lock}/>
      </header>

      {!transaction && !error && <LoadingSpinner label="Ödəniş yüklənir"/>}
      {error && !transaction && <div className={styles.error} role="alert"><p>{error}</p><Link href="/account/listings">Kabinetə qayıt</Link></div>}

      {transaction && <>
        <div className={styles.amount}><small>Ödəniləcək məbləğ</small><strong>{formatAzn(transaction.amount_azn)} <span>{transaction.currency}</span></strong></div>
        <dl className={styles.details}>
          <div><dt>Satıcı</dt><dd>axtar.az</dd></div>
          <div><dt>Xidmət</dt><dd>{transaction.service_title} · {transaction.days} gün</dd></div>
          <div><dt>Təyinat</dt><dd>{transaction.item_title}</dd></div>
          <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{transaction.transaction_id}</dd></div>
          {token && <div><dt>Token</dt><dd className={styles.mono}>{token.slice(0, 12)}…</dd></div>}
        </dl>
        {error && <p className={styles.inlineError} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="button" onClick={() => void cancel()} disabled={stage !== "idle"}>Ləğv et</button>
          <button type="button" className={styles.pay} onClick={() => void pay()} disabled={stage !== "idle"}>
            {stage === "processing" ? <><span className={styles.dots} aria-hidden="true"><i/><i/><i/></span>Təsdiqlənir</> : stage === "leaving" ? "Sayta qayıdılır…" : `Ödə · ${formatAzn(transaction.amount_azn)} ${transaction.currency}`}
          </button>
        </div>
      </>}
      <footer className={styles.foot}><ShieldCheck size={14}/>Ödənişdən sonra avtomatik olaraq axtar.az-a qaytarılacaqsınız.</footer>
    </section>
  </div>;
}
