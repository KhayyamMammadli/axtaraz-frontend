"use client";

import { useSession } from "../auth/session";
import { useState } from "react";
import { ChevronDown, Copy } from "lucide-react";
import styles from "./review-panel.module.css";

const types = {
  report: ["Şikayət hazırla", "Şikayətin səbəbi"],
  response: ["Cavab yaz", "Biznesin cavabı"],
};

export function ReviewDraft({ kind, businessId, reviewId }: { kind: keyof typeof types; businessId: number; reviewId: number }) {
  const {customer, loading, error} = useSession();
  // ProfileTrustSections has already checked the review's business-scoped grant.
  const storageKey = customer && !loading && !error
    ? ["axtar","review",kind,businessId,reviewId,customer.id].join(":") : undefined;
  return <Draft key={storageKey} kind={kind} storageKey={storageKey}/>;
}

function Draft({kind,storageKey}: {kind:keyof typeof types;storageKey?:string}) {
  const [title, label] = types[kind];
  const [text, setText] = useState(() => {
    if (!storageKey) return "";
    try { return sessionStorage.getItem(storageKey)?.slice(0, 2000) ?? ""; }
    catch { return ""; }
  });
  const [message, setMessage] = useState("");
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(text.trim());
      setMessage("Qaralama kopyalandı.");
    } catch {
      setMessage("Mətni seçib əl ilə kopyalayın.");
    }
  }

  return <details className={styles.draft}>
    <summary>{title} <ChevronDown size={16} aria-hidden="true"/></summary>
    <small>{storageKey ? "Qaralama bu vərəqdə saxlanır." : "Bölmədən çıxanda qaralama silinir."} Göndərilmir.</small>
    <label>{label}
      <textarea rows={4} maxLength={2000} value={text} onChange={event => {
        const value = event.target.value;
        setText(value);
        setMessage("");
        if (!storageKey) return;
        try {
          if (value.trim()) sessionStorage.setItem(storageKey, value);
          else sessionStorage.removeItem(storageKey);
        } catch { setMessage("Qaralama saxlanmadı. Çıxmazdan əvvəl mətni kopyalayın."); }
      }}/>
    </label>
    <button type="button" onClick={copyDraft} disabled={!text.trim()}>
      <Copy size={16} aria-hidden="true"/> Qaralamanı kopyala
    </button>
    <small role="status">{message}</small>
  </details>;
}
