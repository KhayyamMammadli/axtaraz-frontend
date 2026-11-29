"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, LockKeyhole, Phone } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthFeedback } from "./auth-feedback";
import { postAuth, type AuthResult } from "./client-api";
import { formatMobileNumber, mobileNumberPattern } from "./phone";
import { verifyRegistration } from "./session";
import { clearOtpChallenge, rememberOtpChallenge } from "./otp-challenge";
import { loginDestination } from "./login-destination";
import { resetPasswordError } from "./reset-password-validation";
import styles from "./login.module.css";

export function OtpForm({ mode = "verify", initialPhone = "", initialResult, initialSentAt, onResend, onChangePhone }: {
  mode?: "verify" | "reset";
  initialPhone?: string;
  initialResult?: AuthResult;
  initialSentAt?: number;
  onResend?: () => void;
  onChangePhone?: () => void;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState({ password: false, password_confirmation: false });
  const [message, setMessage] = useState(initialResult?.otpMessage || initialResult?.message || "");
  const [deadline, setDeadline] = useState(() => initialResult?.expiresIn ? (initialSentAt ?? Date.now()) + initialResult.expiresIn * 1000 : 0);
  const [retryAt, setRetryAt] = useState(() => initialResult?.retryAfter ? (initialSentAt ?? Date.now()) + initialResult.retryAfter * 1000 : 0);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"verify" | "send" | null>(null);
  const [completed, setCompleted] = useState(false);
  const locked = useRef(false);
  const readOnlyPhone = Boolean(initialPhone && (initialResult || mode === "reset"));
  const resendWait = Math.max(0, Math.ceil((retryAt - now) / 1000));
  const remaining = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;

  useEffect(() => {
    if (!deadline && !retryAt) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline, retryAt]);

  async function resend() {
    if (locked.current || resendWait || !mobileNumberPattern.test(phone)) return;
    if (onResend) { onResend(); return; }
    locked.current = true;
    setPending("send");
    setError("");
    try {
      const result = await postAuth("otp/send", { mobile_number: phone });
      const time = Date.now();
      if (mode === "verify") rememberOtpChallenge(phone, result);
      setNow(time);
      setDeadline(result.expiresIn ? time + result.expiresIn * 1000 : 0);
      setRetryAt(result.retryAfter ? time + result.retryAfter * 1000 : 0);
      setCode("");
      setMessage(result.otpMessage || result.message || "Təsdiq kodu göndərildi.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Təsdiq kodu göndərilmədi.");
    } finally {
      setPending(null);
      locked.current = false;
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || completed || !/^\d{6}$/.test(code)) return;
    const form = new FormData(event.currentTarget);
    const password = form.get("password");
    const confirmation = form.get("password_confirmation");
    if (mode === "reset") {
      const validationError = resetPasswordError(password, confirmation);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    locked.current = true;
    setPending("verify");
    setError("");
    try {
      if (mode === "verify") {
        await verifyRegistration(phone, code);
        clearOtpChallenge();
        setCompleted(true);
        router.replace(loginDestination(new URLSearchParams(window.location.search).get("next")));
        router.refresh();
      } else {
        await postAuth("reset-password", {
          mobile_number: phone, otp_code: code, password, password_confirmation: confirmation,
        });
        setCompleted(true);
        router.replace("/login?passwordReset=1");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Təsdiqləmə alınmadı.");
    } finally {
      setPending(null);
      locked.current = false;
    }
  }

  if (completed) return <LoadingSpinner label={mode === "reset" ? "Giriş səhifəsi açılır" : "Kabinet açılır"}/>;

  return <form className={styles.form} onSubmit={submit} aria-busy={Boolean(pending)}>
    {message && <p className={styles.message} role="status">{message}</p>}
    <label className={styles.field}><span>Mobil nömrə</span><span className={styles.inputWrap}>
      <Phone size={19} aria-hidden="true"/>
      <input type="tel" autoComplete="tel-national" inputMode="tel" placeholder="(055) 000-00-00" required
        readOnly={readOnlyPhone} disabled={Boolean(pending)} value={phone} pattern={mobileNumberPattern.source}
        onChange={event => { setPhone(formatMobileNumber(event.target.value)); setDeadline(0); setRetryAt(0); setCode(""); setMessage(""); }}/>
    </span></label>
    <label className={styles.field}><span>SMS təsdiq kodu</span><span className={styles.inputWrap}>
      <KeyRound size={19} aria-hidden="true"/>
      <input className={styles.otpCode} type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        pattern="[0-9]{6}" placeholder="000000" required value={code} disabled={Boolean(pending)}
        onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}/>
    </span></label>
    {remaining !== null && <p className={styles.otpExpiry}>{remaining ? `Kodun vaxtı: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}` : "Kodun vaxtı bitib. Yeni kod istəyə bilərsiniz."}</p>}
    {mode === "reset" && ([
      ["password", "Yeni şifrə"],
      ["password_confirmation", "Yeni şifrənin təkrarı"],
    ] as const).map(([name, label]) => (
      <label key={name} className={styles.field}><span>{label}</span><span className={styles.inputWrap}>
        <LockKeyhole size={19} aria-hidden="true"/>
        <input type={visible[name] ? "text" : "password"} name={name} minLength={8} maxLength={1024}
          autoComplete="new-password" required disabled={Boolean(pending)}/>
        <button type="button" className={styles.passwordToggle} aria-label={`${label} — ${visible[name] ? "gizlət" : "göstər"}`}
          aria-pressed={visible[name]} onClick={() => setVisible(current => ({ ...current, [name]: !current[name] }))}>
          {visible[name] ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}
        </button>
      </span></label>
    ))}
    <button className={styles.submit} type="submit" disabled={Boolean(pending) || code.length !== 6}>
      {pending === "verify" ? <LoadingSpinner label="Təsdiq yoxlanır" size="inline"/> : mode === "reset" ? "Şifrəni yenilə" : "Nömrəni təsdiqlə"}
    </button>
    <div className={styles.otpActions}>
      <button type="button" disabled={Boolean(pending) || Boolean(resendWait) || !mobileNumberPattern.test(phone)} onClick={() => void resend()}>
        {pending === "send" ? <LoadingSpinner label="Kod göndərilir" size="inline"/> : `Kodu yenidən göndər${resendWait ? ` (${resendWait} san.)` : ""}`}
      </button>
      {onChangePhone && <button type="button" disabled={Boolean(pending)} onClick={onChangePhone}>Nömrəni dəyiş</button>}
    </div>
    <AuthFeedback error={error} onDismiss={() => setError("")}/>
  </form>;
}
