"use client";

import { useRef, useState, type FormEvent } from "react";
import { Phone } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthFeedback } from "./auth-feedback";
import { formatMobileNumber, mobileNumberPattern } from "./phone";
import { postAuth, type AuthResult } from "./client-api";
import { OtpForm } from "./otp-form";
import styles from "./login.module.css";

export function ForgotPasswordForm() {
  const [phone, setPhone] = useState("");
  const [challenge, setChallenge] = useState<AuthResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !mobileNumberPattern.test(phone)) return;
    lock.current = true;
    setPending(true);
    setError("");
    try {
      setChallenge(await postAuth("forgot-password", { mobile_number: phone }));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Kod göndərilmədi.");
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  if (challenge) return <OtpForm mode="reset" initialPhone={phone} initialResult={challenge}
    onResend={() => setChallenge(null)} onChangePhone={() => { setPhone(""); setChallenge(null); }}/>;

  return <form className={styles.form} onSubmit={submit} aria-busy={pending}>
    <label className={styles.field}><span>Mobil nömrə</span><span className={styles.inputWrap}>
      <Phone aria-hidden="true" size={19}/>
      <input type="tel" name="phone" autoComplete="tel-national" inputMode="tel" placeholder="(055) 000-00-00"
        required value={phone} pattern={mobileNumberPattern.source} onChange={event => setPhone(formatMobileNumber(event.target.value))}/>
    </span></label>
    <button className={styles.submit} type="submit" disabled={pending}>
      {pending ? <LoadingSpinner size="inline" label="Kod göndərilir"/> : "Kod göndər"}
    </button>
    <AuthFeedback error={error} onDismiss={() => setError("")}/>
  </form>;
}
