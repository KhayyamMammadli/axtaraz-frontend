"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, FileText } from "lucide-react";
import { isLetterDate, letterFileLimit, letterFileType, publicLetters } from "./reference-letters-data";
import styles from "./reference-letters.module.css";

export { publicLetters };

type DocumentView = { url: string; pdf: boolean };

function DocumentLink({ url, pdf, issuer }: DocumentView & { issuer: string }) {
  return <div className={styles.document}>
    {!pdf && <img src={url} alt={issuer + " — tövsiyə məktubu"} loading="lazy" referrerPolicy="no-referrer" />}
    <a href={url} target="_blank" rel="noopener noreferrer">
      {pdf ? "PDF sənədini" : "Şəkli"} yeni vərəqdə aç <ArrowUpRight size={16} aria-hidden="true"/>
    </a>
  </div>;
}

export function ReferenceLetters({ rows }: { rows: ReturnType<typeof publicLetters> }) {
  if (!rows.length) return null;
  return <section className={styles.letters}>
    <h3>Tövsiyə məktubları</h3>
    {rows.map(row => <details key={row.id}>
      <summary>
        <FileText size={20} aria-hidden="true"/>
        <span><strong>{row.issuer}</strong>{row.project}</span>
        <time dateTime={row.issuedAt}>{row.issuedAt.split("-").reverse().join(".")}</time>
        <ChevronDown size={18} aria-hidden="true"/>
      </summary>
      <DocumentLink {...row} />
    </details>)}
  </section>;
}

function DraftFile({ file, issuer }: { file: File; issuer: string }) {
  const [view, setView] = useState<DocumentView>();
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    async function inspect() {
      if (!file.size || file.size > letterFileLimit) {
        setError("Boş olmayan, həcmi 10 MB-dək fayl seçin.");
        return;
      }
      const type = letterFileType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
      if (cancelled) return;
      if (!type) {
        setError("PDF, JPG, PNG və ya WebP faylı seçin.");
        return;
      }
      url = URL.createObjectURL(new Blob([file], { type }));
      setView({ url, pdf: type === "application/pdf" });
    }
    void inspect().catch(() => {
      if (!cancelled) setError("Faylı oxumaq mümkün olmadı. Başqa fayl seçin.");
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);
  if (error) return <p role="alert">{error}</p>;
  return view ? <DocumentLink {...view} issuer={issuer} /> : <p role="status">Fayl yoxlanır…</p>;
}

export function LetterDraft({ businessTitle }: { businessTitle: string }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [issuer, setIssuer] = useState("");
  const [project, setProject] = useState("");
  const [date, setDate] = useState("");
  const [attachment, setAttachment] = useState<{ file: File; version: number }>();
  const [consent, setConsent] = useState(false);
  const invalidDate = Boolean(date) && !isLetterDate(date);
  return <div className={styles.draft}>
    <p>Yalnız bu cihazda önbaxış. Məlumatlar saxlanmır və serverə göndərilmir.</p>
    <label>Məktubu verən təşkilat
      <input value={issuer} maxLength={120} onChange={event => setIssuer(event.target.value)} />
    </label>
    <label>Məktubun tarixi
      <input type="date" value={date} aria-invalid={invalidDate} onChange={event => setDate(event.target.value)} />
      {invalidDate && <span role="alert">Bugünkü və ya əvvəlki tarixi seçin.</span>}
    </label>
    <label>Layihə və ya xidmət
      <input value={project} maxLength={200} onChange={event => setProject(event.target.value)} />
    </label>
    <label>Məktub · PDF, JPG, PNG, WebP · 10 MB-dək
      <span className={styles.filePicker}>
        <span>{attachment?.file.name || "Fayl seç"}</span>
        <input ref={fileInput} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={event => {
        const file = event.target.files?.[0];
        setAttachment(previous => file ? { file, version: (previous?.version ?? 0) + 1 } : undefined);
        setConsent(false);
      }} />
      </span>
    </label>
    <label className={styles.consent}>
      <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
      Məktubun paylaşılması üçün təşkilatın razılığını almışam.
    </label>
    {attachment && <div className={styles.preview}>
      <strong>{issuer.trim() || businessTitle}</strong>
      {project.trim() && <p>{project.trim()}</p>}
      {date && !invalidDate && <time dateTime={date}>{date.split("-").reverse().join(".")}</time>}
      <DraftFile key={attachment.version} file={attachment.file} issuer={issuer.trim() || businessTitle} />
      <button className={styles.remove} type="button" onClick={() => {
        if (fileInput.current) fileInput.current.value = "";
        setAttachment(undefined);
        setConsent(false);
        fileInput.current?.focus();
      }}>Faylı sil</button>
    </div>}
  </div>;
}
