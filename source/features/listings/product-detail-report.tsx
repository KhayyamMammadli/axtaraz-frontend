"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageApiError } from "@/features/messages/api";
import { createTicket, maxSupportText } from "@/features/support/api";
import { ticketLink } from "@/features/support/ticket-link";
import { reportContext, reportReasons, reportSubject } from "./listing-contact";
import type { Listing } from "./data";
import styles from "./product-detail.module.css";

type Props = {
  listing: Listing;
  ticket?: number;
  onCreated: (id: number) => void;
  onBusy: (busy: boolean) => void;
};

export function ListingReport({ listing, ticket, onCreated, onBusy }: Props) {
  const inFlight = useRef(false);
  const previous = useRef<{ message: string; key: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const context = reportContext(listing);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ticket || inFlight.current) return;
    const subject = reportSubject(listing.id, reason);
    if (!subject) {
      setError("Şikayətin səbəbini seçin.");
      return;
    }
    const data = new FormData(event.currentTarget);
    inFlight.current = true;
    onBusy(true);
    setSending(true);
    setError("");
    try {
      const details = String(data.get("details") || "").trim();
      const message = [context, details].filter(Boolean).join("\n");
      const identity = JSON.stringify([subject, message]);
      if (previous.current?.message !== identity) previous.current = { message: identity, key: crypto.randomUUID() };
      onCreated(await createTicket(subject, message, undefined, {
        product_id: listing.id, idempotency_key: previous.current.key,
      }));
    } catch (reason) {
      setError(reason instanceof MessageApiError ? reason.message : "Göndəriş təsdiqlənmədi. Müraciətlərinizi yoxlayın.");
    } finally {
      inFlight.current = false;
      setSending(false);
      onBusy(false);
    }
  }
  if (ticket)
    return (
      <>
        <p role="status">Elan №{listing.id} üzrə müraciətiniz qeydə alındı. İzləmə kodu <strong>№{ticket}</strong></p>
        <Link prefetch={false} className={styles.confirm} href={ticketLink(ticket)}>
          Müraciətə bax
        </Link>
      </>
    );
  return (
    <form onSubmit={submit}>
      <p>Elan №{listing.id} haqqında müraciətiniz Axtar.az dəstək xidmətinə göndəriləcək.</p>
      <label>
        Şikayətin səbəbi
        <select name="reason" required value={reason} onChange={event => setReason(event.target.value)} disabled={sending}>
          <option value="" disabled>
            Seçin
          </option>
          {reportReasons.map(label => <option key={label}>{label}</option>)}
        </select>
      </label>
      <label>
        Əlavə məlumat
        <textarea
          name="details"
          rows={3}
          disabled={sending}
          maxLength={Math.max(0, maxSupportText - context.length - 1)}
        />
      </label>
      {error && <p role="alert">{error} <Link prefetch={false} href="/messages?view=support">Müraciətlərim</Link></p>}
      <button className={styles.confirm} disabled={sending || !reason}>
        {sending ? "Göndərilir…" : "Şikayəti göndər"}
      </button>
    </form>
  );
}
