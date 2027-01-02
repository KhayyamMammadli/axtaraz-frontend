"use client";

import { AuthForm } from "./auth-form";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, restoreAccount } from "./session";
import { restorePeriod } from "./restore-period";
import { formatMobileNumber, formattedPhoneInput, rememberRecoveryPhone, mobileNumberPattern } from "./phone";
import { Eye, EyeOff, LockKeyhole, Phone } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthFeedback } from "./auth-feedback";
import { AuthError, listingAuthFailure } from "./client-api";
import { rememberOtpChallenge } from "./otp-challenge";
import { authHref, loginDestination } from "./login-destination";
import { loginViewClick } from "./login-modal-store";
import styles from "./login.module.css";

type LoginProps = {
  next?: string | null;
  onDone?: () => void;
  passwordReset?: boolean;
  /** The form is a part of the ad form: every step stays on the page, which shows the account after signing in */
  inline?: {
    phone: string;
    onRegister: (phone: string) => void;
    onVerify: (phone: string) => void;
    onRecover: (phone: string) => void;
  };
};

/** `onDone` is set when the form lives in the login modal: after signing in the page stays (refreshed) unless `next` is given */
export function LoginForm({ next: nextProp, onDone, passwordReset: resetDone = false, inline }: LoginProps = {}) {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [passwordReset, setPasswordReset] = useState(resetDone);
  const [phone, setPhone] = useState(inline?.phone ?? "");
  const [accountDeleted, setAccountDeleted] = useState(false);
  const [restore, setRestore] = useState<{ until?: string; password: string; remember: boolean } | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("accountDeleted") === "1") {
      setAccountDeleted(true);
      url.searchParams.delete("accountDeleted");
      window.history.replaceState(null, "", url);
    }
    if (url.searchParams.get("passwordReset") !== "1") return;
    setPasswordReset(true);
    url.searchParams.delete("passwordReset");
    window.history.replaceState(null, "", url);
  }, []);

  const period = restorePeriod(restore?.until);
  function nextParam() { return nextProp ?? new URLSearchParams(window.location.search).get("next"); }
  function finishLogin() {
    if (inline) return;
    if (onDone) {
      onDone();
      if (nextProp) {
        const target = loginDestination(nextProp);
        const current = window.location.pathname + window.location.search;
        // The active editor owns unsaved File objects. Resume IDs are only for a full return.
        if (target.replace(/&resume=[a-f0-9-]+$/, "") !== current) router.replace(target);
      }
    } else router.replace(loginDestination(nextParam()));
    router.refresh();
  }

  async function confirmRestore() {
    if (!restore || pending) return;
    setPending(true); setError("");
    try {
      await restoreAccount(formatMobileNumber(phone), restore.password, restore.remember);
      finishLogin();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Hesab bərpa edilmədi.");
      setRestore(null);
    }
    finally { setPending(false); }
  }
  useEffect(() => {
    if (!passwordReset) return;
    const timer = window.setTimeout(() => setPasswordReset(false), 6500);
    return () => window.clearTimeout(timer);
  }, [passwordReset]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setShowPassword(false);
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true); setError("");
    try {
      await login(formatMobileNumber(String(data.get("phone") || "")), String(data.get("password") || ""), data.get("remember") === "on");
      finishLogin();
    } catch (error) {
      if (error instanceof AuthError && error.accountDeleted) {
        setRestore({ until: error.restoreUntil, password: String(data.get("password") || ""), remember: data.get("remember") === "on" });
        return;
      }
      if (error instanceof AuthError && error.verificationRequired) {
        if (inline) {
          inline.onVerify(phone);
          return;
        }
        const next = loginDestination(nextParam());
        rememberOtpChallenge(phone);
        onDone?.();
        router.push(`/verify-otp?${new URLSearchParams({ next })}`);
        return;
      }
      setError(inline ? listingAuthFailure(error, false) : error instanceof Error ? error.message : "Giriş mümkün olmadı.");
    }
    finally { setPending(false); }
  }

  return (
    <AuthForm className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span>Mobil nömrə</span>
        <span className={styles.inputWrap}>
          <Phone aria-hidden="true" size={19} />
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="(050) 000-00-00"
            inputMode="tel"
            value={phone}
            pattern={mobileNumberPattern.source}
            title="Nömrəni (050) 000-00-00 formatında daxil edin"
            onChange={event => { setPhone(formattedPhoneInput(event.currentTarget)); setRestore(null); }}
            required
          />
        </span>
      </label>

      <label className={styles.field}>
        <span>Şifrə</span>
        <span className={styles.inputWrap}>
          <LockKeyhole aria-hidden="true" size={19} />
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            placeholder={inline ? " " : undefined}
            required
            aria-label="Şifrə" onChange={() => setRestore(null)}
          />
          <button
            type="button"
            className={styles.passwordToggle}
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Şifrəni gizlət" : "Şifrəni göstər"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </span>
      </label>

      <div className={styles.options}>
        <label className={styles.remember}>
          <input type="checkbox" name="remember" onChange={()=>setRestore(null)}/>
          <span>30 gün yadda saxla</span>
        </label>
        {inline ? <button type="button" className={styles.forgot} disabled={pending} onClick={() => inline.onRecover(phone)}>
          Şifrəni unutmusunuz?
        </button> : <Link prefetch={false} href={authHref("/forgot-password", nextProp)} className={styles.forgot} onClick={event => { rememberRecoveryPhone(phone); loginViewClick(event, "forgot", loginDestination(nextParam())); }}>
          Şifrəni unutmusunuz?
        </Link>}
      </div>

      <p className={styles.hint}>Ortaq cihazda «30 gün yadda saxla» seçimini işarələməyin.</p>
      <button className={styles.submit} type="submit" disabled={pending} aria-busy={pending}>{pending ? <LoadingSpinner size="inline" label="Giriş edilir"/> : "Daxil olun"}</button>
      <AuthFeedback error={error} success={passwordReset ? "Şifrə uğurla yeniləndi." : accountDeleted ? "Hesabınız silindi. 14 gün ərzində nömrəniz və şifrənizlə daxil olub onu bərpa edə bilərsiniz." : undefined}
        onDismiss={() => { setError(""); setPasswordReset(false); setAccountDeleted(false); }}/>
      {restore && <div role="alertdialog" aria-labelledby="restore-title" className={styles.restoreBox}>
        <strong id="restore-title">Bu hesab silinib</strong>
        <p>{period ? `Bərpa üçün ${period.days} gün qalıb (${period.date} tarixinədək). ` : ""}Bərpa zamanı hesabınız, elanlarınız, biznesləriniz və bloq yazılarınız yenidən aktiv olacaq.</p>
        <div>
          <button type="button" disabled={pending} onClick={() => setRestore(null)}>Xeyr</button>
          <button type="button" disabled={pending} onClick={() => void confirmRestore()}>{pending ? "Bərpa edilir…" : "Bəli, bərpa et"}</button>
        </div>
      </div>}

      <div className={styles.register}>
        <span>{inline ? "Hesabınız yoxdur?" : "Hələ də qeydiyyatdan keçməmisiniz?"}</span>
        {inline ? <button type="button" disabled={pending} onClick={() => inline.onRegister(phone)}>Qeydiyyat</button> : <Link prefetch={false} href={authHref("/register", nextProp)} onClick={event => loginViewClick(event, "register", loginDestination(nextParam()))}>Qeydiyyat</Link>}
      </div>
    </AuthForm>
  );
}
