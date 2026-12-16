"use client";

import { useLayoutEffect, useId, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "@/features/auth/session";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { messagesApi } from "@/features/messages/api";
import { findDirectConversation } from "./direct-conversation";
import type { Ownership } from "./api";
import styles from "./business-profile.module.css";

type Props = {
  business: Pick<Ownership, "id" | "title">;
  onContact: (event: "message") => void;
  showContacts: () => void;
  onPreview?: () => void;
};

export function BusinessMessage({ business, onContact, showContacts, onPreview }: Props) {
  const { customer, loading } = useSession();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<AbortController | null>(null);
  const heading = useId();
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    setChecking(false);
    setFailed(false);
    dialog.current?.close();
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [business.id, customer?.id]);

  async function open() {
    if (onPreview) return onPreview();
    if (pending.current) return;
    setFailed(false);
    if (!customer || business.id <= 0) return dialog.current?.showModal();
    const request = new AbortController();
    pending.current = request;
    setChecking(true);
    try {
      const id = await findDirectConversation(business.id, customer.id, request.signal,
        (page, signal) => messagesApi("/discussions?page=" + page, { signal }));
      if (request.signal.aborted) return;
      if (id) {
        onContact("message");
        router.push("/messages?meta_id=" + id);
        return;
      }
    } catch {
      if (request.signal.aborted) return;
      setFailed(true);
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setChecking(false);
      }
    }
    dialog.current?.showModal();
  }

  const signIn = !customer && business.id > 0;
  return <>
    <button type="button" className={styles.message} disabled={loading || checking} aria-busy={checking}
      onClick={open}><MessageCircle size={18} aria-hidden="true"/>{checking ? "Yoxlanır…" : "Mesaj yaz"}</button>
    <dialog ref={dialog} className={styles.chatDialog} aria-labelledby={heading}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.chatPanel}>
        <div className={styles.chatHeading}>
          <h2 id={heading}>{business.title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Bağla"><X size={20}/></button>
        </div>
        <p>{signIn ? "Bizneslə yazışmaq üçün hesabınıza daxil olun." : failed
          ? "Söhbəti yoxlamaq mümkün olmadı."
          : "Bu bizneslə yeni yazışma hələ aktiv deyil. Əlaqə məlumatlarından istifadə edə bilərsiniz."}</p>
        {signIn && <a href="/messages" onClick={event => {
          dialog.current?.close();
          loginLinkClick(event, { next: window.location.pathname });
        }}>Daxil ol</a>}
        {failed && <button type="button" onClick={() => { dialog.current?.close(); void open(); }}>Yenidən yoxla</button>}
        <button type="button" className={styles.contactLink} onClick={() => { dialog.current?.close(); showContacts(); }}>Əlaqə məlumatları</button>
      </div>
    </dialog>
  </>;
}
