"use client";

import { useLayoutEffect, useId, useRef } from "react";
import { ArrowUpRight, ChevronRight, MessageCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "@/features/auth/session";
import { openLoginModal } from "@/features/auth/login-modal-store";
import type { Ownership } from "./api";
import styles from "./business-profile.module.css";

type Props = {
  business: Pick<Ownership, "id" | "title">;
  onContact: (event: "message" | "whatsapp") => void;
  showContacts?: () => void;
  whatsapp?: string;
  revealWhatsApp?: () => void;
  busy: boolean;
  trialMessage?: () => void;
  onPreview?: () => void;
};

export function BusinessMessage({ business, onContact, showContacts, whatsapp, revealWhatsApp, busy, trialMessage, onPreview }: Props) {
  const { customer, loading } = useSession();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const internal = !!trialMessage || Number.isSafeInteger(business.id) && business.id > 0;
  const hasWhatsApp = Boolean(whatsapp || revealWhatsApp);
  useLayoutEffect(() => { dialog.current?.close(); }, [business.id, customer?.id]);

  function openChat() {
    dialog.current?.close();
    if (trialMessage) return trialMessage();
    const next = "/messages?business_id=" + business.id;
    if (!customer) return openLoginModal({ next });
    onContact("message");
    router.push(next);
  }

  function open() {
    if (onPreview) return onPreview();
    if (!hasWhatsApp && internal && (customer || trialMessage)) return openChat();
    dialog.current?.showModal();
  }

  const externalLabel = <>
    <img src="/img/WhatsApp.svg" width={23} height={23} alt=""/>
    <span>WhatsApp-da yaz</span><ArrowUpRight size={18} aria-hidden="true"/>
  </>;
  return <>
    <button type="button" className={styles.message} disabled={internal && loading}
      onClick={open}><MessageCircle size={18} aria-hidden="true"/>Mesaj yaz</button>
    <dialog ref={dialog} className={styles.chatDialog} aria-labelledby={heading}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.chatPanel}>
        <div className={styles.chatHeading}>
          <h2 id={heading}>{business.title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Bağla"><X size={20}/></button>
        </div>
        {hasWhatsApp && internal && <p>Necə yazmaq istəyirsiniz?</p>}
        {internal && <button type="button" className={styles.chatOption} onClick={openChat}>
          <MessageCircle size={23} aria-hidden="true"/>
          <span>Axtar.az-da yaz{!customer && !trialMessage && <small>Hesabınıza daxil olun</small>}</span>
          <ChevronRight size={18} aria-hidden="true"/>
        </button>}
        {whatsapp ? <a className={styles.chatOption} href={whatsapp} target="_blank" rel="noopener noreferrer"
          onClick={() => { dialog.current?.close(); onContact("whatsapp"); }}>{externalLabel}</a>
          : revealWhatsApp && <button type="button" className={styles.chatOption} disabled={busy}
            onClick={() => { dialog.current?.close(); revealWhatsApp(); }}>{externalLabel}</button>}
        {!internal && !hasWhatsApp && <p>Bu bizneslə yazışma aktiv deyil.</p>}
        {!hasWhatsApp && showContacts && <button type="button" className={styles.contactLink}
          onClick={() => { dialog.current?.close(); showContacts(); }}>Əlaqə məlumatları</button>}
      </div>
    </dialog>
  </>;
}
