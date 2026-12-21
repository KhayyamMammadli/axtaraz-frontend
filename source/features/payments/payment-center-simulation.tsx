"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, FlaskConical, LockKeyhole, ShieldCheck } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { cancelPayment, confirmPayment, formatAzn, loadPayment, paymentReturnHref, type PaymentTransaction } from "./api";
import { simulationNotice, simulationState } from "./simulation-status";
import styles from "./payment-center-simulation.module.css";

export function PaymentCenterSimulation({ transactionId }: { transactionId: string; token: string }) {
  return <Simulation key={transactionId} id={transactionId}/>;
}

type Action = "confirm" | "cancel" | "check";
function Simulation({ id }: { id: string }) {
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState(id ? "" : "Ödəniş tapılmadı.");
  const [stage, setStage] = useState<Action | "idle" | "leaving">("idle");
  const [uncertain, setUncertain] = useState<Action | null>(null);
  const lock = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    if (!id) return;
    mounted.current = true;
    const controller = new AbortController();
    loadPayment(id, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (simulationState(id, data) === "closed") {
        window.location.replace(paymentReturnHref(data));
        return;
      }
      setTransaction(data);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Ödəniş məlumatı yüklənmədi.");
    });
    return () => { mounted.current = false; controller.abort(); };
  }, [id]);

  async function run(action: Action) {
    if (!id || lock.current || (action !== "check" && (!transaction || uncertain))) return;
    lock.current = true;
    setStage(action);
    setError("");
    try {
      const next = await (action === "cancel" ? cancelPayment(id) : action === "confirm" ? confirmPayment(id) : loadPayment(id));
      if (!mounted.current) return;
      if (simulationState(id, next) === "closed") {
        setStage("leaving");
        window.location.replace(paymentReturnHref(next));
        return;
      }
      setTransaction(next);
      if (action !== "check") setUncertain(action);
      // A verified pending status permits cancelling again, but never resubmit an uncertain confirmation.
      if (action === "check" && uncertain === "cancel") setUncertain(null);
      setError(action === "cancel" ? "Ləğv təsdiqlənmədi. Əməliyyat hələ gözləyir." : "Əməliyyat hələ gözləyir.");
    } catch {
      if (!mounted.current) return;
      if (action !== "check") setUncertain(action);
      setError(action === "cancel" ? "Ləğv təsdiqlənmədi. Əməliyyatın statusunu yoxlayın."
        : action === "confirm" ? "Təsdiq cavabı alınmadı. Yenidən ödəmədən statusu yoxlayın."
        : "Əməliyyatın statusu alınmadı. Yenidən yoxlayın.");
    }
    lock.current = false;
    setStage("idle");
  }

  const busy = stage !== "idle";
  const checking = stage === "check" ? "Yoxlanılır…" : "Statusu yenidən yoxla";
  return <div className={styles.screen}>
    <div className={styles.testBanner}><FlaskConical size={15}/>Sınaq rejimi</div>
    <section className={styles.card} aria-busy={busy}>
      <header className={styles.head}>
        <span className={styles.logo}><CreditCard size={22}/></span>
        <div><strong>{transaction?.payment_direction ?? "Ödəniş mərkəzi"}</strong><small>Sınaq əməliyyatı</small></div>
        <LockKeyhole size={18} className={styles.lock}/>
      </header>
      {!transaction && !error && <LoadingSpinner label="Ödəniş yüklənir"/>}
      {error && !transaction && <div className={styles.error} role="alert">
        <p>{error}</p>
        {id && <><span className={styles.mono}>{id}</span><button type="button" disabled={busy} onClick={() => void run("check")}>{checking}</button></>}
        <Link prefetch={false} href="/account/listings">Kabinetə qayıt</Link>
      </div>}
      {transaction && <>
        <div className={styles.amount}><small>Ödəniləcək məbləğ</small><strong>{formatAzn(transaction.amount_azn)} <span>{transaction.currency}</span></strong></div>
        <dl className={styles.details}>
          <div><dt>Satıcı</dt><dd>axtar.az</dd></div>
          <div><dt>Xidmət</dt><dd>{transaction.service_title} · {transaction.days} gün</dd></div>
          <div><dt>Təyinat</dt><dd>{transaction.item_title}</dd></div>
          <div><dt>Ödəniş nömrəsi</dt><dd className={styles.mono}>{transaction.transaction_id}</dd></div>
        </dl>
        {error && <p className={styles.inlineError} role="alert">{error}</p>}
        {!uncertain && <p className={styles.simulationNote} role="note">{simulationNotice}</p>}
        <div className={styles.actions}>
          {uncertain ? <button type="button" className={styles.pay} disabled={busy} onClick={() => void run("check")}>{checking}</button> : <>
            <button type="button" onClick={() => void run("cancel")} disabled={busy}>{stage === "cancel" ? "Ləğv edilir…" : "Ləğv et"}</button>
            <button type="button" className={styles.pay} onClick={() => void run("confirm")} disabled={busy}>
              {stage === "confirm" ? "Təsdiqlənir…" : stage === "leaving" ? "Sayta qayıdılır…" : `Ödə · ${formatAzn(transaction.amount_azn)} ${transaction.currency}`}
            </button>
          </>}
        </div>
      </>}
      <footer className={styles.foot}><ShieldCheck size={14}/>Yekun status təsdiqlənəndə Axtar.az-a qayıdacaqsınız.</footer>
    </section>
  </div>;
}
