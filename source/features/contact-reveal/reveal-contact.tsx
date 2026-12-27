"use client";

import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { createContactCore, ContactPhone, RevealedContacts } from "./core.generated";
import styles from "./reveal-contact.module.css";

export type { ContactPhone, RevealedContacts };
export type RevealResult = RevealedContacts | { error: string };

type Grecaptcha = {
  ready(callback: () => void): void;
  render(element: HTMLElement, options: { sitekey: string; hl?: string; callback(token: string): void; "expired-callback"?(): void }): number;
};

let core: ReturnType<typeof createContactCore> | undefined;
let script: Promise<Grecaptcha> | undefined;

// The generated browser module must not run while rendering a public profile on the server.
async function contactCore() {
  const { createContactCore } = await import("./core.generated");
  core ??= createContactCore(async (action, body) => {
    const response = await fetch(`/api/contact/${action}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store",
      // A call leaves the page for the dialer: the count is still sent
      keepalive: action === "event",
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  });
  return core;
}

function loadRecaptcha() {
  const scope = window as typeof window & { grecaptcha?: Grecaptcha; axtarRecaptchaLoaded?: () => void };
  script ??= new Promise<Grecaptcha>((resolve, reject) => {
    scope.axtarRecaptchaLoaded = () => scope.grecaptcha!.ready(() => resolve(scope.grecaptcha!));
    const tag = document.createElement("script");
    tag.src = "https://www.google.com/recaptcha/api.js?onload=axtarRecaptchaLoaded&render=explicit&hl=az";
    tag.async = true;
    tag.onerror = () => { script = undefined; tag.remove(); reject(new Error("reCAPTCHA yüklənmədi.")); };
    document.head.appendChild(tag);
  });
  return script;
}

function CaptchaDialog({ siteKey, message, onDone }: { siteKey: string; message?: string; onDone(token?: string): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
    let alive = true;
    loadRecaptcha().then(grecaptcha => {
      if (alive && box.current && !box.current.childElementCount) {
        grecaptcha.render(box.current, { sitekey: siteKey, hl: "az", callback: token => onDone(token) });
      }
    }).catch(reason => { if (alive) setError(reason instanceof Error ? reason.message : "reCAPTCHA yüklənmədi."); });
    return () => { alive = false; };
  }, [siteKey, onDone]);
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="contact-captcha-title" onCancel={() => onDone()}>
    <h2 id="contact-captcha-title">Robot olmadığınızı təsdiqləyin</h2>
    <p>{message || "Siz tez-tez nömrəyə baxırsınız. Davam etmək üçün robot olmadığınızı təsdiqləyin."}</p>
    <div ref={box} className={styles.captcha}/>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <button type="button" className={styles.close} onClick={() => onDone()}>Bağla</button>
  </dialog>;
}

/** Shows the reCAPTCHA in a dialog; resolves with its token, or undefined when the visitor closes it */
function askCaptcha(siteKey: string, message?: string) {
  return new Promise<string | undefined>(resolve => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    let finished = false;
    const done = (token?: string) => {
      if (finished) return;
      finished = true;
      resolve(token);
      setTimeout(() => { root.unmount(); host.remove(); });
    };
    root.render(<CaptchaDialog siteKey={siteKey} message={message} onDone={done}/>);
  });
}

/**
 * "Nömrəni göstər" of an ad (product) or a business (ownership: also its social accounts and WhatsApp). Over the limit of numbers the visitor is asked to pass
 * a reCAPTCHA first (nobody is blocked); the numbers come encrypted from api.axtar.az (see core.src.js).
 */
export async function revealContact(type: "product" | "ownership", id: number): Promise<RevealResult> {
  try {
    const client = await contactCore();
    let answer = await client.reveal(type, id);
    for (let round = 0; answer.status === "captcha" && round < 3; round++) {
      const token = await askCaptcha(answer.siteKey, answer.message);
      if (!token) return { error: "Nömrəni görmək üçün robot olmadığınızı təsdiqləyin." };
      answer = await client.reveal(type, id, token);
    }
    if (answer.status === "ok") return { phones: answer.phones, socials: answer.socials, whatsapp: answer.whatsapp };
    if (answer.status === "missing") return { error: answer.message || "Əlaqə məlumatı tapılmadı." };
    return { error: ("message" in answer && answer.message) || "Nömrə yüklənmədi. Yenidən cəhd edin." };
  } catch {
    return { error: "Nömrə yüklənmədi. Yenidən cəhd edin." };
  }
}

/** Counts an opened ("view") or called ("call") phone of an ad; false when it could not be sent */
export async function countContact(event: "view" | "call", listingId: number) {
  try {
    return await (await contactCore()).count(event, listingId);
  } catch {
    return false;
  }
}

/** tel: link of a number given by revealContact */
export function telHref(phone: ContactPhone) {
  const digits = phone.number.replace(/\D/g, "");
  return digits ? `tel:${phone.number.trim().startsWith("+") ? "+" : ""}${digits}` : "";
}
