"use client";

import { useEffect, useState } from "react";
import { MessageSquareReply, Star } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { loadOwnerReviews, replyToReview, type OwnerReview, type OwnerReviews } from "./page-api";
import styles from "./owner-panels.module.css";

const date = (value: string | null) => value ? new Date(value).toLocaleDateString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Baku" }) : "";

function Stars({ value }: { value: number }) {
  return <span className={styles.stars} role="img" aria-label={value + " / 5"}>
    {[1, 2, 3, 4, 5].map(index => <Star key={index} size={15} fill={index <= value ? "currentColor" : "none"} aria-hidden="true"/>)}</span>;
}

function Reply({ business, review, canReply, onSent }: { business: number; review: OwnerReview; canReply: boolean; onSent: () => void }) {
  const [text, setText] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    if (busy || !text?.trim()) return;
    setBusy(true);
    setError("");
    try {
      await replyToReview(business, review.id, text.trim());
      setText(undefined);
      onSent();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Cavab göndərilmədi."); }
    finally { setBusy(false); }
  }
  return <>
    {review.reply && <div className={styles.reply}><strong>Cavabınız</strong><p>{review.reply}</p></div>}
    {review.reply_pending && <div className={styles.reply}>
      <strong>{review.reply_status === "rejected" ? "Cavab təsdiqlənmədi" : "Cavab təsdiq gözləyir"}</strong><p>{review.reply_pending}</p>
      {review.reply_status === "rejected" && review.reply_reason && <p className={styles.note}>Səbəb: {review.reply_reason}</p>}
    </div>}
    {canReply && (text === undefined ? <div className={styles.controls}>
      <button type="button" onClick={() => setText(review.reply_pending ?? review.reply ?? "")}><MessageSquareReply size={16} aria-hidden="true"/>
        {review.reply || review.reply_pending ? "Cavabı dəyiş" : "Cavab yaz"}</button>
    </div> : <>
      <textarea rows={3} maxLength={1500} autoFocus aria-label="Rəyə cavab" value={text} onChange={event => setText(event.target.value)}/>
      <div className={styles.controls}>
        <button type="button" className={styles.primary} disabled={busy || !text.trim()} onClick={send}>{busy ? "Göndərilir…" : "Göndər"}</button>
        <button type="button" disabled={busy} onClick={() => setText(undefined)}>Ləğv et</button>
      </div>
      <p className={styles.note}>Cavab yoxlanandan sonra səhifədə görünür.</p>
    </>)}
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </>;
}

/** Reviews of an own business with the replies */
export function OwnerReviewsDialog({ business, onClose }: { business: { id: number; title: string }; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState<OwnerReviews>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    loadOwnerReviews(business.id, page, controller.signal).then(value => { if (!controller.signal.aborted) setState(value); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Rəylər yüklənmədi."); });
    return () => controller.abort();
  }, [business.id, page, attempt]);
  const summary = state?.summary;
  return <BusinessDialog title="Rəylər" subtitle={business.title} onClose={onClose}><div className={styles.panel}>
    {error && <p role="alert" className={styles.error}>{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən yoxla</button></p>}
    {!state ? !error && <p role="status">Rəylər yüklənir…</p> : !state.allowed ? <p>Rəylər bölməsi paketinizə daxil deyil və ya paket aktiv deyil. Plus və daha yuxarı paketlərdə açılır.</p> : <>
      <p className={styles.note}>{summary?.visible && summary.average != null
        ? `Orta qiymət ${summary.average.toLocaleString("az-AZ")} / 5 · ${summary.count} qiymət`
        : `Ulduz statistikası ${summary?.threshold ?? 50} nəfər qiymət verəndən sonra görünəcək.`}</p>
      {!state.data.length && <p>Hələ yazılı rəy yoxdur.</p>}
      {state.data.map(review => <article key={review.id} className={styles.item}>
        <header><strong>{review.author_name || "İstifadəçi"}</strong><Stars value={review.stars}/></header>
        {review.published_at && <span className={styles.note}>{date(review.published_at)}</span>}
        {review.text && <p>{review.text}</p>}
        <Reply key={review.id + (review.reply_pending ?? "")} business={business.id} review={review} canReply={state.can_reply} onSent={() => setAttempt(value => value + 1)}/>
      </article>)}
      {state.meta.last_page > 1 && <div className={styles.controls}>
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Əvvəlki</button>
        <span>{page} / {state.meta.last_page}</span>
        <button type="button" disabled={page >= state.meta.last_page} onClick={() => setPage(page + 1)}>Növbəti</button>
      </div>}
    </>}
  </div></BusinessDialog>;
}
