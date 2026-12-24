"use client";

import { useId, useState } from "react";
import { PenLine, Star } from "lucide-react";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { refreshSession, useSession } from "@/features/auth/session";
import styles from "./review-panel.module.css";

type Draft = { stars: number; text: string };

function readDraft(key: string): Draft | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (value && Number.isInteger(value.stars) && value.stars >= 1 && value.stars <= 5 &&
        typeof value.text === "string" && value.text.length <= 2000 && value.text.trim()) return value;
  } catch { /* Storage may be unavailable. Keep the editor usable. */ }
  return null;
}

function DraftEditor({ storageKey }: { storageKey: string }) {
  const group = useId();
  const [saved, setSaved] = useState(() => readDraft(storageKey));
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(saved?.stars ?? 0);
  const [text, setText] = useState(saved?.text ?? "");
  const [error, setError] = useState("");

  function store(next: Draft | null) {
    try {
      if (next) sessionStorage.setItem(storageKey, JSON.stringify(next));
      else sessionStorage.removeItem(storageKey);
      setSaved(next);
      setText(next?.text ?? "");
      setStars(next?.stars ?? 0);
      setEditing(false);
      setError("");
    } catch {
      setError("Brauzerdə yaddaşa giriş mümkün olmadı. Yenidən cəhd edin.");
    }
  }

  return <div className={styles.composer}>
    {!editing && <>
      {saved && <div className={styles.saved} role="status">
        <strong>Qaralamanız · {saved.stars} / 5</strong>
        <p>{saved.text}</p>
        <small>Yalnız bu vərəqdə saxlanılıb. Dərc edilməyib.</small>
      </div>}
      <div className={styles.controls}>
        <button className={styles.write} type="button" onClick={() => setEditing(true)}>
          <PenLine size={17} aria-hidden="true"/>{saved ? "Redaktə et" : "Rəy yaz"}
        </button>
        {saved && <button className={styles.cancel} type="button" onClick={() => store(null)}>Qaralamanı sil</button>}
      </div>
    </>}
    {editing && <form onSubmit={event => {
      event.preventDefault();
      if (stars && text.trim()) store({ stars, text: text.trim() });
    }}>
      <fieldset className={styles.score}>
        <legend>Biznesi qiymətləndirin</legend>
        {[1, 2, 3, 4, 5].map(score => <label key={score}>
          <input type="radio" name={group} aria-label={score + " ulduz"} value={score} checked={stars === score}
            onChange={() => setStars(score)} required/>
          <Star size={26} aria-hidden="true" fill={stars >= score ? "currentColor" : "none"}/>
        </label>)}
      </fieldset>
      <label className={styles.comment}>Rəyiniz
        <textarea required maxLength={2000} rows={4} placeholder="Bu bizneslə təcrübəniz necə oldu?" value={text}
          onChange={event => setText(event.target.value)}/>
      </label>
      {stars > 0 && text.trim() && <div className={styles.saved}>
        <strong>Önbaxış · {stars} / 5</strong><p>{text.trim()}</p>
      </div>}
      <small>Bu biznes üçün bir qaralama saxlanır. İctimai rəylərə əlavə edilmir.</small>
      <div className={styles.controls}>
        <button type="submit" className={styles.write} disabled={!stars || !text.trim()}>Qaralamanı saxla</button>
        <button type="button" className={styles.cancel} onClick={() => {
          setText(saved?.text ?? "");
          setStars(saved?.stars ?? 0);
          setEditing(false);
          setError("");
        }}>Ləğv et</button>
      </div>
    </form>}
    {error && <small role="alert">{error}</small>}
  </div>;
}

export type ReviewAccess = "owner" | "checking" | "error" | "visitor";

export function ReviewComposer({ id, access, denied }: { id: number; access: ReviewAccess; denied: boolean }) {
  const { customer, loading, error } = useSession();
  if (access === "owner") return null;
  if (error) return <button type="button" className={styles.write} onClick={() => void refreshSession()}>Hesabı yenidən yoxla</button>;
  if (loading || access === "checking") return <button type="button" className={styles.write} disabled>Rəy yaz</button>;
  if (!customer) return <div className={styles.guest}>
    <button type="button" className={styles.write} onClick={() => openLoginModal()}>
      <PenLine size={17} aria-hidden="true"/>Rəy yaz
    </button>
    <small>Rəy yazmaq üçün hesabınıza daxil olun.</small>
  </div>;
  if (access === "error") return <small role="status">Rəy yazmaq icazəsi yoxlanılmadı. Səhifəni yeniləyin.</small>;
  if (denied || customer.id <= 0) return <small>Bu hesabla həmin biznesə rəy yazmaq mümkün deyil.</small>;
  // Remount when the session changes so one account never sees another's draft.
  const key = `axtar:review:${id}:${customer.id}`;
  return <DraftEditor key={key} storageKey={key}/>;
}
