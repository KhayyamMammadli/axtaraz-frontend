"use client";

import { useEffect, useRef, useState } from "react";
import { ListingTerms } from "./listing-terms";
import type { AuthResult } from "@/features/auth/client-api";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { LoginForm } from "@/features/auth/login-form";
import { OtpForm } from "@/features/auth/otp-form";
import { RegisterForm } from "@/features/auth/register-form";
import styles from "@/features/auth/login.module.css";

type Step =
  | { screen: "register" | "login" | "recover"; phone: string; reset?: boolean; registered?: boolean }
  | { screen: "verify"; phone: string; result?: AuthResult; from: "register" | "login" };

const headings = {
  login: "Hesaba giriş",
  verify: "Nömrəni təsdiqləyin",
  recover: "Şifrənin bərpası",
};

/**
 * Registration (or login) of a guest under the ad form. `onVerifying` gets the number while its SMS code is awaited:
 * the ad is sent by itself when that number is confirmed.
 */
export function ListingGuestAccess({ onVisibility, onVerifying, onResumeListing }: {
  onVisibility: (visible: boolean) => void;
  onVerifying: (phone: string) => void;
  onResumeListing: () => void;
}) {
  const [step, setStep] = useState<Step>({ screen: "register", phone: "" });
  const panel = useRef<HTMLElement>(null);
  const previousScreen = useRef(step.screen);

  useEffect(() => {
    const node = panel.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => onVisibility(entry.isIntersecting),
      { rootMargin: "0px 0px -135px" });
    observer.observe(node);
    return () => { observer.disconnect(); onVisibility(false); };
  }, [onVisibility]);

  useEffect(() => {
    if (previousScreen.current === step.screen) return;
    previousScreen.current = step.screen;
    panel.current?.scrollIntoView({ block: "nearest" });
    if (step.screen === "verify") return;
    const field = step.screen === "login" && step.phone ? "password" : "phone";
    panel.current?.querySelector<HTMLInputElement>(`input[name="${field}"]`)?.focus();
  }, [step]);

  useEffect(() => { onVerifying(step.screen === "verify" ? step.phone : ""); }, [step, onVerifying]);

  const login = (phone: string, registered = false) => setStep({ screen: "login", phone, registered });
  const recover = (phone: string) => setStep({ screen: "recover", phone });
  const register = (phone: string) => setStep({ screen: "register", phone });

  return <section id="listing-access" className={styles.listingAccess} ref={panel}
    aria-label={step.screen === "register" ? "Hesab məlumatları" : undefined}
    aria-labelledby={step.screen !== "register" ? "listing-access-title" : undefined}>
    {step.screen !== "register" && <h2 id="listing-access-title" aria-live="polite">{headings[step.screen]}</h2>}
    {step.screen === "verify" && <ListingTerms verifying/>}
    {step.screen === "register" && <RegisterForm initialPhone={step.phone} onLogin={login} onRecover={recover}
      onVerify={(phone, result) => setStep({ screen: "verify", phone, result, from: "register" })}/>}
    {step.screen === "login" && <>
      {step.registered && <p role="status">Bu nömrə ilə hesabınız var. Daxil olmaq üçün şifrənizi yazın.</p>}
      {step.reset && <p role="status">Şifrə yeniləndi. Yeni şifrənizlə daxil olun.</p>}
      <LoginForm inline={{
        phone: step.phone, onRegister: register,
        onRecover: recover,
        onVerify: phone => setStep({ screen: "verify", from: "login", phone }),
      }}/>
    </>}
    {step.screen === "recover" && <ForgotPasswordForm initialPhone={step.phone}
      onBack={login} onResumeListing={onResumeListing} onReset={phone => setStep({ screen: "login", phone, reset: true })}/>}
    {(step.screen === "register" || step.screen === "login") && <ListingTerms/>}
    {step.screen === "verify" && step.from === "register" && <div className={styles.existingAccount}>
      <span>Bu nömrə ilə hesabınız var?</span>
      <button type="button" onClick={() => login(step.phone)}>Daxil ol</button>
    </div>}
    {step.screen === "verify" && <OtpForm inline initialPhone={step.phone} initialResult={step.result}
      onChangePhone={() => (step.from === "register" ? register : login)(step.phone)}/>}
  </section>;
}
