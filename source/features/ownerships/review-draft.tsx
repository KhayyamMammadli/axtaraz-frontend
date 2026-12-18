"use client";

import { useState } from "react";
import { ChevronDown, Copy } from "lucide-react";
import styles from "./review-panel.module.css";

const types = {
  report: ["Şikayət hazırla", "Şikayətin səbəbi"],
  response: ["Cavab yaz", "Biznesin cavabı"],
};

export function ReviewDraft({ kind }: { kind: keyof typeof types }) {
  const [title, label] = types[kind];
  const [text, setText] = useState("");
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
    <small>Yalnız qaralamadır. Göndərilmir və bölmədən çıxanda silinir.</small>
    <label>{label}
      <textarea rows={4} value={text} onChange={event => { setText(event.target.value); setMessage(""); }}/>
    </label>
    <button type="button" onClick={copyDraft} disabled={!text.trim()}>
      <Copy size={16} aria-hidden="true"/> Qaralamanı kopyala
    </button>
    <small role="status">{message}</small>
  </details>;
}
