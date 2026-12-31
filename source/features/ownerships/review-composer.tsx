"use client";

import { useEffect, useId, useState } from "react";
import { PenLine, Star } from "lucide-react";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { refreshSession, useSession } from "@/features/auth/session";
import { loadMyReview, removeMyReview, saveMyReview, type MyReview } from "./page-api";
import styles from "./review-panel.module.css";

const states = {
  none: "Qiymətiniz yoxlanandan sonra görünəcək.",
  pending: "Qiymətiniz yoxlanandan sonra görünəcək.",
  approved: "Qiymətiniz təsdiqlənib və hesablanır.",
  rejected: "Qiymətiniz təsdiqlənmədi.",
};

export function Stars({ value }: { value: number }) {
  return <span className={styles.stars} role="img" aria-label={value + " / 5"}>
    {[1, 2, 3, 4, 5].map(index => <Star key={index} size={16} fill={index <= value ? "currentColor" : "none"} aria-hidden="true"/>)}
  </span>;
}

function ReviewEditor({ id }: { id: number }) {
  const group = useId();
  const [saved, setSaved] = useState<MyReview | null>();
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  function show(review: MyReview | null) {
    setSaved(review);
    setStars(review?.stars ?? 0);
    setText(review?.text ?? "");
    setEditing(false);
    setError("");
  }
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    loadMyReview(id, controller.signal).then(review => { if (!controller.signal.aborted) show(review); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Rəyiniz yüklənmədi."); });
    return () => controller.abort();
  }, [id, attempt]);

  async function run(action: () => Promise<MyReview | null>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { show(await action()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Rəy saxlanmadı."); }
    finally { setBusy(false); }
  }

  if (saved === undefined) return error
    ? <small role="alert">{error} <button type="button" className={styles.cancel} onClick={() => setAttempt(value => value + 1)}>Yenidən yoxla</button></small>
    : <button type="button" className={styles.write} disabled>Rəy yaz</button>;
  const written = text.trim();
  const valid = stars > 0 && (!written || written.length >= 3) && !/[<>]/.test(written);
  return <div className={styles.composer}>
    {!editing && <>
      {saved && <div className={styles.saved} role="status">
        <strong>Sizin qiymətiniz <Stars value={saved.stars}/></strong>
        {saved.text && <p>{saved.text}</p>}
        <small>{states[saved.text_status]}{saved.text_status === "rejected" && saved.text_reason ? " Səbəb: " + saved.text_reason : ""}</small>
      </div>}
      <div className={styles.controls}>
        <button className={styles.write} type="button" disabled={busy} onClick={() => setEditing(true)}>
          <PenLine size={17} aria-hidden="true"/>{saved ? "Dəyiş" : "Rəy yaz"}
        </button>
        {saved && <button className={styles.cancel} type="button" disabled={busy}
          onClick={() => void run(async () => { await removeMyReview(id); return null; })}>Sil</button>}
      </div>
    </>}
    {editing && <form onSubmit={event => {
      event.preventDefault();
      if (valid) void run(() => saveMyReview(id, stars, text));
    }}>
      <fieldset className={styles.score}>
        <legend>Biznesi qiymətləndirin</legend>
        {[1, 2, 3, 4, 5].map(score => <label key={score}>
          <input type="radio" name={group} aria-label={score + " ulduz"} value={score} checked={stars === score}
            onChange={() => setStars(score)} required/>
          <Star size={26} aria-hidden="true" fill={stars >= score ? "currentColor" : "none"}/>
        </label>)}
      </fieldset>
      <label className={styles.comment}>Rəyiniz (istəyə bağlı)
        <textarea maxLength={1500} rows={4} placeholder="Bu bizneslə təcrübəniz necə oldu?" value={text}
          onChange={event => setText(event.target.value)}/>
      </label>
      <small>Ulduz və rəy yoxlanandan sonra görünür.</small>
      <div className={styles.controls}>
        <button type="submit" className={styles.write} disabled={busy || !valid}>{busy ? "Göndərilir…" : "Göndər"}</button>
        <button type="button" className={styles.cancel} disabled={busy} onClick={() => show(saved)}>Ləğv et</button>
      </div>
    </form>}
    {error && <small role="alert">{error}</small>}
  </div>;
}

export type ReviewAccess = "owner" | "checking" | "error" | "visitor";

/** One star rating per customer; the owner cannot rate the own business (the API checks both) */
export function ReviewComposer({ id, access }: { id: number; access: ReviewAccess }) {
  const { customer, loading, error } = useSession();
  if (access === "owner") return null;
  if (error) return <button type="button" className={styles.write} onClick={() => void refreshSession()}>Hesabı yenidən yoxla</button>;
  if (loading || access === "checking") return <button type="button" className={styles.write} disabled>Rəy yaz</button>;
  if (!customer) return <div className={styles.guest}>
    <button type="button" className={styles.write} onClick={() => openLoginModal()}>
      <PenLine size={17} aria-hidden="true"/>Rəy yaz
    </button>
    <small>Ulduz vermək və rəy yazmaq üçün hesabınıza daxil olun.</small>
  </div>;
  if (access === "error") return <small role="status">Rəy yazmaq icazəsi yoxlanılmadı. Səhifəni yeniləyin.</small>;
  return <ReviewEditor key={id + "/" + customer.id} id={id}/>;
}
