"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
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
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    card.current?.querySelector<HTMLInputElement>("input[name=phone]")?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { closeLoginModal(); if (home) router.replace("/"); }
    };
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", key); };
  }, [open, home, router]);

  if (!open) return null;
  return (
    <div className={styles.backdrop} onMouseDown={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <div ref={card} className={styles.card} role="dialog" aria-modal="true" aria-labelledby="login-modal-title">
        <button type="button" className={styles.close} onClick={dismiss} aria-label="Bağla"><X size={20}/></button>
        <Link href="/" className={styles.logo} aria-label="Axtar.az ana səhifə" onClick={closeLoginModal}>
          <img src="https://axtar.az/img/logo.svg" alt="axtar.az"/>
        </Link>
        <h2 id="login-modal-title">Xoş gəlmisiniz</h2>
        <p className={styles.subtitle}>Zəhmət olmasa giriş üçün məlumatları daxil edin</p>
        <LoginForm next={next} onDone={closeLoginModal}/>
      </div>
    </div>
  );
}
