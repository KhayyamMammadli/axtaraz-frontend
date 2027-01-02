"use client";

import { formatWait, useOtpLimit } from "./use-otp-limit";
import { AuthForm } from "./auth-form";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, LockKeyhole, Phone } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthFeedback } from "./auth-feedback";
import { postAuth, type AuthResult } from "./client-api";
import { formattedPhoneInput, maskMobileNumber, mobileNumberPattern } from "./phone";
import { recoverListingSession, verifyRegistration } from "./session";
import { clearOtpChallenge, rememberOtpChallenge } from "./otp-challenge";
import { destinationName, loginDestination } from "./login-destination";
import { resetPasswordError } from "./reset-password-validation";
import styles from "./login.module.css";

function codeDigits(value: string) {
  return value.replace(/[\s‐‑–-]/g, "");
}

export function OtpForm({ mode = "verify", initialPhone = "", initialResult, initialSentAt, onResend, onChangePhone, onReset, onResumeListing, inline }: {
  mode?: "verify" | "reset";
  initialPhone?: string;
  initialResult?: AuthResult;
  initialSentAt?: number;
  onResend?: () => void;
  onChangePhone?: () => void;
  /** `reset` mode: the password is renewed */
  onReset?: (phone: string) => void;
  onResumeListing?: () => void;
  /** A part of the ad form: nothing is opened after the confirmation */
  inline?: boolean;
}) {
  const router = useRouter();
  const limit = useOtpLimit();
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState({ password: false, password_confirmation: false });
  const [message, setMessage] = useState(initialResult ? "Təsdiq kodu göndərildi." : "");
  const [deadline, setDeadline] = useState(() => initialResult?.expiresIn ? (initialSentAt ?? Date.now()) + initialResult.expiresIn * 1000 : 0);
  const [retryAt, setRetryAt] = useState(() => initialResult?.retryAfter ? (initialSentAt ?? Date.now()) + initialResult.retryAfter * 1000 : 0);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"verify" | "send" | null>(null);
  const [completed, setCompleted] = useState(false);
  const locked = useRef(false);
  // The reason of the limit is not true any more when the countdown ends
  useEffect(() => { if (!limit.seconds) setError(""); }, [limit.seconds]);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const formRef = useRef<HTMLFormElement>(null);
  const [readOnlyPhone, setReadOnlyPhone] = useState(Boolean(initialPhone && (initialResult || mode === "reset")));
  const codeInput = useRef<HTMLInputElement>(null);
  const expiryId = useId();
  const focusCode = useRef(readOnlyPhone);
  useEffect(() => {
    if (focusCode.current && !pending && readOnlyPhone) {
      codeInput.current?.focus();
      focusCode.current = false;
    }
  }, [pending, readOnlyPhone]);

  function changeCode(value: string) {
    const digits = codeDigits(value);
    if (!/^[0-9]{0,6}$/.test(digits)) return;
    setError("");
    setCode(digits);
  }

  const [target, setTarget] = useState("");
  useEffect(() => {
    if (mode !== "verify" || inline) return;
    setTarget(destinationName(loginDestination(new URLSearchParams(window.location.search).get("next"))) ?? "");
  }, [mode, inline]);
  const resendWait = Math.max(0, limit.seconds, Math.ceil((retryAt - now) / 1000));
  const remaining = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;

  useEffect(() => {
    if (!deadline && !retryAt) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline, retryAt]);

  useEffect(() => {
    if (mode === "verify" && readOnlyPhone && code.length === 6 && !locked.current) formRef.current?.requestSubmit();
  }, [code, mode, readOnlyPhone]);

  function editPhone() {
    if (onChangePhone) { onChangePhone(); return; }
    clearOtpChallenge();
    setReadOnlyPhone(false);
    setCode("");
    setError("");
    setMessage("");
    setDeadline(0);
    setRetryAt(0);
    limit.reset();
  }

  async function resend() {
    if (locked.current || resendWait || !mobileNumberPattern.test(phone)) return;
    if (onResend) { onResend(); return; }
    locked.current = true;
    setPending("send");
    setError("");
    try {
      const result = await postAuth(mode === "reset" ? "forgot-password" : "otp/send", { mobile_number: phone });
      if (!active.current) return;
      const time = Date.now();
      if (mode === "verify" && !inline) rememberOtpChallenge(phone, result);
      focusCode.current = true;
      setNow(time);
      setReadOnlyPhone(true);
      setDeadline(result.expiresIn ? time + result.expiresIn * 1000 : 0);
      setRetryAt(result.retryAfter ? time + result.retryAfter * 1000 : 0);
      setCode("");
      setMessage("Təsdiq kodu göndərildi.");
    } catch (error) {
      setError(limit.handleError(error));
    } finally {
      setPending(null);
      locked.current = false;
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || limit.seconds || completed || (deadline && deadline <= Date.now()) || !mobileNumberPattern.test(phone) || !/^\d{6}$/.test(code)) return;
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
        if (!active.current) return;
        clearOtpChallenge();
        if (inline) return;
        setCompleted(true);
        router.replace(loginDestination(new URLSearchParams(window.location.search).get("next")));
        router.refresh();
      } else {
        const input = { mobile_number: phone, otp_code: code, password: String(password), password_confirmation: String(confirmation) };
        if (onResumeListing) {
          if (await recoverListingSession(input)) {
            onResumeListing();
            return;
          }
        } else {
          await postAuth("reset-password", input);
        }
        if (!active.current) return;
        setCompleted(true);
        onReset?.(phone);
      }
    } catch (error) {
      setError(limit.handleError(error));
    } finally {
      setPending(null);
      locked.current = false;
    }
  }

  if (completed) return <LoadingSpinner label={mode === "reset" ? "Giriş forması açılır" : "Kabinet açılır"}/>;

  return <AuthForm ref={formRef} className={styles.form} onSubmit={submit} aria-busy={Boolean(pending)}>
    {target && <p className={styles.hint}>Təsdiqdən sonra «{target}» bölməsi açılacaq.</p>}
    {readOnlyPhone ? <p className={styles.message} role="status">Təsdiq üçün mobil nömrə · {maskMobileNumber(phone)}</p> : <>
    {message && <p className={styles.message} role="status">{message}</p>}
    <label className={styles.field}><span>Mobil nömrə</span><span className={styles.inputWrap}>
      <Phone size={19} aria-hidden="true"/>
      <input type="tel" autoComplete="tel-national" inputMode="tel" placeholder="(055) 000-00-00" required
        readOnly={readOnlyPhone} disabled={Boolean(pending)} value={phone} pattern={mobileNumberPattern.source}
        onChange={event => { setPhone(formattedPhoneInput(event.currentTarget)); setDeadline(0); setError(""); setRetryAt(0); setCode(""); setMessage(""); limit.reset(); }}/>
    </span></label>
    </>}
    <label className={styles.field}><span>SMS təsdiq kodu</span><span className={styles.inputWrap}>
      <KeyRound size={19} aria-hidden="true"/>
      <input ref={codeInput} className={styles.otpCode} type="text" inputMode="numeric" autoComplete="one-time-code"
        aria-describedby={remaining !== null ? expiryId : undefined}
        pattern="[0-9]{6}" placeholder="000000" required value={code} disabled={Boolean(pending)}
        onPaste={event => {
          // Pasting a complete code replaces a partial or rejected attempt.
          const digits = codeDigits(event.clipboardData.getData("text"));
          if (!/^[0-9]{6}$/.test(digits)) return;
          event.preventDefault();
          changeCode(digits);
        }}
        onChange={event => changeCode(event.target.value)}/>
    </span></label>
    {remaining !== null && <p id={expiryId} className={styles.otpExpiry} role={remaining === 0 ? "status" : undefined}>{remaining ? `Kodun etibarlılıq müddəti: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}` : "Kodun vaxtı bitib. Yeni kod istəyin."}</p>}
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
    <button className={styles.submit} type="submit" disabled={Boolean(pending) || limit.seconds > 0 || remaining === 0 || code.length !== 6 || !mobileNumberPattern.test(phone)}>
      {pending === "verify" ? <LoadingSpinner label="Təsdiq yoxlanır" size="inline"/> : mode === "reset" ? "Şifrəni yenilə" : "Nömrəni təsdiqlə"}
    </button>
    <div className={styles.otpActions}>
      <button type="button" disabled={Boolean(pending) || Boolean(resendWait) || !mobileNumberPattern.test(phone)} onClick={() => void resend()}>
        {pending === "send" ? <LoadingSpinner label="Kod göndərilir" size="inline"/> : `${readOnlyPhone ? "Kodu yenidən göndər" : "Kod göndər"}${resendWait ? ` (${formatWait(resendWait)})` : ""}`}
      </button>
      {readOnlyPhone && <button type="button" disabled={Boolean(pending)} onClick={editPhone}>Nömrəni dəyiş</button>}
    </div>
    <AuthFeedback error={error} wait={limit.seconds} onDismiss={() => setError("")}/>
  </AuthForm>;
}
