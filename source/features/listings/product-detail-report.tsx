"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageApiError } from "@/features/messages/api";
import { createTicket, maxSupportText } from "@/features/support/api";
import type { Listing } from "./data";
import styles from "./product-detail.module.css";

export function ListingReport({ listing }: { listing: Listing }) {
  const inFlight = useRef(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState<number>();
  const context = `Elan №${listing.id} · ${listing.title}\nhttps://axtar.az/ad/${encodeURIComponent(listing.slug)}`;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const data = new FormData(event.currentTarget);
    inFlight.current = true;
    setSending(true);
    setError("");
    try {
      const subject = `Elan №${listing.id} · ${data.get("reason")}`;
      const details = String(data.get("details") || "").trim();
      setTicket(await createTicket(subject, [context, details].filter(Boolean).join("\n")));
    } catch (reason) {
      setError(reason instanceof MessageApiError ? reason.message : "Göndəriş təsdiqlənmədi. Müraciətlərinizi yoxlayın.");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }
  if (ticket)
    return (
      <>
        <p role="status">Şikayətiniz dəstək xidmətinə göndərildi.</p>
        <Link className={styles.confirm} href={`/messages?view=support&ticket=${ticket}`}>
          Müraciətə bax
        </Link>
      </>
    );
  return (
    <form onSubmit={submit}>
      <p>Elan №{listing.id} haqqında müraciətiniz Axtar.az dəstək xidmətinə göndəriləcək.</p>
      <label>
        Şikayətin səbəbi
        <select name="reason" required defaultValue="" disabled={sending}>
          <option value="" disabled>
            Seçin
          </option>
          <option>Yanlış məlumat</option>
          <option>Təkrar elan</option>
          <option>Dələduzluq şübhəsi</option>
          <option>Digər</option>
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
      {error && <p role="alert">{error}</p>}
      <button className={styles.confirm} disabled={sending}>
        {sending ? "Göndərilir…" : "Şikayəti göndər"}
      </button>
    </form>
  );
}
