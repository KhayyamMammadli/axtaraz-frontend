"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { createTicket } from "@/features/support/api";
import { ticketLink } from "@/features/support/ticket-link";
import type { Ownership } from "./api";
import styles from "./business-profile.module.css";

// This is a support request, not a deletion. Keep the business visible even after submission.
export function BusinessRemovalRequest({ business }: { business: Ownership }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState<number | null>(null);
  const [error, setError] = useState("");
  async function submit() {
    if (lock.current || ticket) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const id = await createTicket("Biznesin silinməsi üçün müraciət", [
        business.title + " (biznes № " + business.id + ")",
        "Biznesi daimi silmək istəyirəm. Xahiş edirəm, əvvəlcə aktiv elanlar və paket qalığı ilə bağlı nəticələri izah edin və təsdiqimi alın.",
      ].join("\n"));
      setTicket(id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Müraciət təsdiqlənmədi.");
      lock.current = false;
    } finally { setBusy(false); }
  }
  return <>
    <button type="button" className={styles.removalLink} onClick={() => dialog.current?.showModal()}>Silmə üçün müraciət</button>
    <dialog ref={dialog} className={styles.removal} aria-labelledby={heading} onCancel={event => { if (busy) event.preventDefault(); }}>
      <h2 id={heading}>{business.title} · № {business.id}</h2>
      {ticket ? <p role="status">Müraciət qəbul edildi. Biznes hələ silinməyib. <Link prefetch={false} href={ticketLink(ticket)}>Müraciətə bax</Link></p> : <>
        <p>Biznesin daimi silinməsi üçün dəstəyə müraciət göndərə bilərsiniz. Müraciət biznesi və elanları silmir.</p>
        <p>Aktiv elanların və paket qalığının taleyini dəqiqləşdirdikdən sonra silinməni ayrıca təsdiqləyin.</p>
        {error && <p role="alert">{error} <Link prefetch={false} href="/messages?view=support">Müraciətləri yoxla</Link></p>}
      </>}
      <footer>
        <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{ticket ? "Bağla" : "İmtina et"}</button>
        {!ticket && <button type="button" disabled={busy} onClick={() => void submit()}>{busy ? "Göndərilir…" : "Dəstəyə göndər"}</button>}
      </footer>
    </dialog>
  </>;
}
