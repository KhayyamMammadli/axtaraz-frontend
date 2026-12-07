"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, restoreAccount } from "./session";
import { formatMobileNumber, mobileNumberPattern } from "./phone";
import { Eye, EyeOff, LockKeyhole, Phone } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthFeedback } from "./auth-feedback";
import { AuthError } from "./client-api";
import { rememberOtpChallenge } from "./otp-challenge";
import { loginDestination } from "./login-destination";
import styles from "./login.module.css";

/** `onDone` is set when the form lives in the login modal: after signing in the page stays (refreshed) unless `next` is given */
export function LoginForm({ next: nextProp, onDone }: { next?: string | null; onDone?: () => void } = {}) {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [passwordReset, setPasswordReset] = useState(false);
  const [phone, setPhone] = useState("");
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

  function nextParam() { return nextProp ?? new URLSearchParams(window.location.search).get("next"); }
  function finishLogin() {
    if (onDone) {
      onDone();
      if (nextProp) router.replace(loginDestination(nextProp));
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
        const next = loginDestination(nextParam());
        rememberOtpChallenge(phone, { message: error.message });
        onDone?.();
        router.push(`/verify-otp?${new URLSearchParams({ next })}`);
        return;
      }
      setError(error instanceof Error ? error.message : "Giriş mümkün olmadı.");
    }
    finally { setPending(false); }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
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
            onChange={event => {
              const input = event.currentTarget;
              const raw = input.value;
              const cursor = input.selectionStart ?? raw.length;
              const formatted = formatMobileNumber(raw);
              setPhone(formatted);
              if (cursor < raw.length) {
                const count = raw.slice(0, cursor).replace(/\D/g, "").length;
                let position = 0, seen = 0;
                while (position < formatted.length && seen < count) { if (/\d/.test(formatted[position])) seen++; position++; }
                requestAnimationFrame(() => input.setSelectionRange(position, position));
              }
            }}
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
            required
            aria-label="Şifrə"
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
          <input type="checkbox" name="remember" />
          <span>Məni yadda saxla</span>
        </label>
        <Link href="/forgot-password" className={styles.forgot} onClick={onDone}>
          Şifrəni unutmusunuz?
        </Link>
      </div>

      <button className={styles.submit} type="submit" disabled={pending} aria-busy={pending}>{pending ? <LoadingSpinner size="inline" label="Giriş edilir"/> : "Daxil olun"}</button>
      <AuthFeedback error={error} success={passwordReset ? "Şifrə uğurla yeniləndi." : accountDeleted ? "Hesabınız silindi. 14 gün ərzində nömrəniz və şifrənizlə daxil olub onu bərpa edə bilərsiniz." : undefined}
        onDismiss={() => { setError(""); setPasswordReset(false); setAccountDeleted(false); }}/>
      {restore && <div role="alertdialog" aria-labelledby="restore-title" className={styles.restoreBox}>
        <strong id="restore-title">Bu hesab silinib</strong>
        <p>Hesabınızı {restore.until ? `${new Date(restore.until).toLocaleDateString("az-AZ")} tarixinədək ` : ""}bərpa edə bilərsiniz. Bərpa edildikdə hesabınız, elanlarınız, bizneslərəniz və bloq yazılarınız yenidən aktiv olacaq.</p>
        <div>
          <button type="button" disabled={pending} onClick={() => setRestore(null)}>Xeyr</button>
          <button type="button" disabled={pending} onClick={() => void confirmRestore()}>{pending ? "Bərpa edilir…" : "Bəli, bərpa et"}</button>
        </div>
      </div>}

      <div className={styles.register}>
        <span>Hələ də qeydiyyatdan keçməmisiniz?</span>
        <Link href="/register" onClick={onDone}>Qeydiyyat</Link>
      </div>
    </form>
  );
}
