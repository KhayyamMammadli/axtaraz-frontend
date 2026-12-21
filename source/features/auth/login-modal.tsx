"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { destinationName } from "./login-destination";
import { LoginForm } from "./login-form";
import { closeLoginModal, useLoginModal } from "./login-modal-store";
import { useSession } from "./session";
import styles from "./login-modal.module.css";

export function LoginModal() {
  const { open, next, home } = useLoginModal();
  const { customer } = useSession();
  const router = useRouter();
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open && customer) closeLoginModal(); }, [open, customer]);

  function dismiss() {
    closeLoginModal();
    if (home) router.replace("/");
  }

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    card.current?.querySelector<HTMLInputElement>("input[name=phone]")?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeLoginModal();
        if (home) router.replace("/");
        return;
      }
      if (event.key !== "Tab" || !card.current) return;
      const items = Array.from(card.current.querySelectorAll<HTMLElement>(
        "a[href], button:enabled, input:enabled:not([type=hidden]), [tabindex='0']",
      )).filter(node => node.getClientRects().length > 0 && node.tabIndex >= 0);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (!card.current.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", key); if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true }); };
  }, [open, home, router]);

  if (!open) return null;
  const destination = destinationName(next || window.location.pathname);
  return (
    <div className={styles.backdrop} onMouseDown={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <div ref={card} className={styles.card} role="dialog" aria-modal="true" aria-labelledby="login-modal-title">
        <button type="button" className={styles.close} onClick={dismiss} aria-label="Bağla"><X size={20}/></button>
        <Link prefetch={false} href="/" className={styles.logo} aria-label="Axtar.az ana səhifə" onClick={closeLoginModal}>
          <img src="/img/logo.svg" alt="axtar.az"/>
        </Link>
        <h2 id="login-modal-title">Xoş gəlmisiniz</h2>
        <p className={styles.subtitle}>{destination ? `«${destination}» bölməsinə keçmək üçün daxil olun.` : "Davam etmək üçün hesabınıza daxil olun."}</p>
        <LoginForm next={next} onDone={closeLoginModal}/>
      </div>
    </div>
  );
}
