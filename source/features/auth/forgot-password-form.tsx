"use client";

import { formatWait, useOtpLimit } from "./use-otp-limit";
import { AuthForm } from "./auth-form";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Phone } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthFeedback } from "./auth-feedback";
import { formattedPhoneInput, mobileNumberPattern, takeRecoveryPhone } from "./phone";
import { postAuth, type AuthResult } from "./client-api";
import { authHref } from "./login-destination";
import { loginViewClick } from "./login-modal-store";
import { OtpForm } from "./otp-form";
import styles from "./login.module.css";

/** Lives in the login modal: number, then the SMS code with the new password; `onReset` runs when the password is renewed */
export function ForgotPasswordForm({ next, showLogin, onReset }: { next?: string | null; showLogin: boolean; onReset: () => void }) {
  const limit = useOtpLimit();
  const [phone, setPhone] = useState("");
  const [challenge, setChallenge] = useState<AuthResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  // The reason of the limit is not true any more when the countdown ends
  useEffect(() => { if (!limit.seconds) setError(""); }, [limit.seconds]);

  useEffect(() => {
    const previous = takeRecoveryPhone();
    if (previous) setPhone(previous);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || limit.seconds || !mobileNumberPattern.test(phone)) return;
    lock.current = true;
    setPending(true);
    setError("");
    try {
      setChallenge(await postAuth("forgot-password", { mobile_number: phone }));
    } catch (error) {
      setError(limit.handleError(error));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  if (challenge) return <OtpForm mode="reset" initialPhone={phone} initialResult={challenge}
    onChangePhone={() => setChallenge(null)} onReset={onReset}/>;

  return <AuthForm className={styles.form} onSubmit={submit} aria-busy={pending}>
    <label className={styles.field}><span>Mobil nömrə</span><span className={styles.inputWrap}>
      <Phone aria-hidden="true" size={19}/>
      <input type="tel" name="phone" autoComplete="tel-national" inputMode="tel" placeholder="(055) 000-00-00"
        required disabled={pending} value={phone} pattern={mobileNumberPattern.source} onChange={event => { setPhone(formattedPhoneInput(event.currentTarget)); setError(""); limit.reset(); }}/>
    </span></label>
    <button className={styles.submit} type="submit" disabled={pending || limit.seconds > 0}>
      {pending ? <LoadingSpinner size="inline" label="Kod göndərilir"/> : limit.seconds ? `Kod göndər (${formatWait(limit.seconds)})` : "Kod göndər"}
    </button>
    <AuthFeedback error={error} wait={limit.seconds} onDismiss={() => setError("")}/>
    {showLogin && <div className={styles.register}>
      <span>Şifrəniz yadınızdadır?</span>
      <Link prefetch={false} href={authHref("/login", next)} onClick={event => loginViewClick(event, "login", next)}>Daxil ol</Link>
    </div>}
  </AuthForm>;
}
