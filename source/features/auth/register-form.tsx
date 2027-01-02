"use client";

import { AuthForm } from "./auth-form";

import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AuthError, listingAuthFailure, postAuth, type AuthResult } from "./client-api";
import { AuthFeedback } from "./auth-feedback";
import { authHref } from "./login-destination";
import { loginViewClick } from "./login-modal-store";
import { rememberOtpChallenge } from "./otp-challenge";
import { CircleAlert, Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { resetPasswordError } from "./reset-password-validation";
import { formatMobileNumber, formattedPhoneInput, mobileNumberPattern, rememberRecoveryPhone } from "./phone";
import styles from "./login.module.css";

/**
 * Lives in the login modal; `onDone` closes it before going to the number confirmation page.
 * With `onVerify` it is a part of the ad form: all fields at once, the number is confirmed in the same place.
 */
type RegisterProps = {
  next?: string | null;
  onDone?: () => void;
  initialPhone?: string;
  onVerify?: (phone: string, result: AuthResult) => void;
  onLogin?: (phone: string, registered?: boolean) => void;
  onRecover?: (phone: string) => void;
};

export function RegisterForm({ next, onDone, initialPhone = "", onVerify, onLogin, onRecover }: RegisterProps = {}) {
  const router = useRouter();
  const [details, setDetails] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);
  const [phone, setPhone] = useState(initialPhone);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const emailErrorId = useId();
  const accountPrompt = useRef<HTMLDivElement>(null);
  const showAccountPrompt = Boolean(emailError && onVerify && onLogin);

  function changeEmail() {
    setEmailError("");
    requestAnimationFrame(() => {
      emailRef.current?.focus();
      emailRef.current?.select();
    });
  }
  const lock = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || showAccountPrompt) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const registration = {
      mobile_number: formatMobileNumber(phone),
      email: String(formData.get("email") ?? "").trim(),
      name: String(formData.get("firstName") ?? "").trim(),
      last_name: String(formData.get("lastName") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
      password_confirmation: String(formData.get("passwordRepeat") ?? ""),
    };

    setEmailError("");
    setShowPassword(false);
    setShowRepeatPassword(false);
    setError("");
    const issue = resetPasswordError(registration.password, registration.password_confirmation);
    if (issue) { setDetails(false); setError(issue); return; }
    if (!onVerify && !details) {
      setDetails(true);
      requestAnimationFrame(() => form.querySelector<HTMLInputElement>('[name="firstName"]')?.focus());
      return;
    }
    if (!registration.name || !registration.last_name) {
      setError("Adınızı və soyadınızı daxil edin.");
      return;
    }
    lock.current = true;
    setPending(true);
    try {
      const result = await postAuth("register", registration);
      form.reset();
      if (onVerify) {
        onVerify(registration.mobile_number, result);
        return;
      }
      rememberOtpChallenge(registration.mobile_number, result);
      onDone?.();
      router.push(authHref("/verify-otp", next));
    } catch (error) {
      if (onLogin && error instanceof AuthError && error.registrationConflict === "phone") {
        onLogin(registration.mobile_number, true);
        return;
      }
      if (error instanceof AuthError && error.registrationConflict === "email") {
        setDetails(false);
        setEmailError(error.message);
        requestAnimationFrame(() => {
          const target = accountPrompt.current ?? emailRef.current;
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ block: "center" });
        });
        return;
      }
      setError(onVerify ? listingAuthFailure(error, true) : error instanceof Error ? error.message : "Qeydiyyat xidməti ilə əlaqə qurulmadı.");
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  const nameFields = (
    <>
      <label className={styles.field}>
        <span>Ad</span>
        <span className={styles.inputWrap}>
          <UserRound aria-hidden="true" size={19} />
          <input type="text" name="firstName" disabled={!onVerify && !details} maxLength={100} placeholder="Adınızı daxil edin" autoComplete="given-name" required />
        </span>
      </label>

      <label className={styles.field}>
        <span>Soyad</span>
        <span className={styles.inputWrap}>
          <UserRound aria-hidden="true" size={19} />
          <input type="text" name="lastName" disabled={!onVerify && !details} maxLength={100} placeholder="Soyadınızı daxil edin" autoComplete="family-name" required />
        </span>
      </label>
    </>
  );
  const phoneField = (
    <label className={styles.field}>
      <span>Mobil nömrə</span>
      <span className={styles.inputWrap}>
        <Phone aria-hidden="true" size={19} />
        <input type="tel" name="phone" autoComplete="tel-national" inputMode="tel" placeholder="(055) 000-00-00" required value={phone} pattern={mobileNumberPattern.source} title="(050) 000-00-00" onChange={event=>setPhone(formattedPhoneInput(event.currentTarget))}/>
      </span>
    </label>
  );
  const emailField = (
    <label className={styles.field}>
      <span>E-poçt ünvanı</span>
      <span className={styles.inputWrap}>
        <Mail aria-hidden="true" size={19} />
        <input ref={emailRef} type="email" name="email" maxLength={254} autoComplete="email" placeholder="hello@mail.com" required
          aria-invalid={!!emailError} aria-describedby={emailError ? emailErrorId : undefined}
          onChange={() => setEmailError("")} />
      </span>
    </label>
  );

  return (
    <AuthForm className={styles.form} onSubmit={handleSubmit} aria-busy={pending}>
      {!onVerify && <p className={styles.hint}>{details ? "2 / 2 · Ad və soyad" : "1 / 2 · Əlaqə və şifrə"}</p>}
      {onLogin && !emailError && <div className={styles.existingAccount}>
        <span>Hesabınız var?</span>
        <button type="button" disabled={pending} onClick={() => onLogin(phone)}>Mövcud hesabla daxil ol</button>
      </div>}
      {showAccountPrompt && onLogin && <div ref={accountPrompt} tabIndex={-1} className={styles.accountPrompt}>
        <div role="alert" id={emailErrorId}>
          <CircleAlert size={21} aria-hidden="true"/>
          <div><strong>Bu e-poçtla artıq hesab açılıb</strong>
            <p>Hesab sizindirsə, mobil nömrənizlə daxil olun. Elanınızın məlumatları saxlanacaq.</p>
          </div>
        </div>
        <button type="button" className={styles.submit} onClick={() => onLogin(phone)}>Daxil ol</button>
        <div className={styles.promptLinks}>
          {onRecover && <button type="button" onClick={() => onRecover(phone)}>Şifrəni unutmusunuz?</button>}
          <button type="button" onClick={changeEmail}>E-poçtu dəyiş</button>
        </div>
      </div>}
      <div hidden={details || showAccountPrompt} className={onVerify ? styles.embeddedFields : undefined}>
        {onVerify ? nameFields : phoneField}
        {emailField}
        {emailError && !showAccountPrompt && <div className={styles.emailConflict}>
          <p id={emailErrorId} role="alert">{emailError} Hesab sizindirsə, mobil nömrənizlə daxil olun.</p>
          <div>
            {onLogin
              ? <button type="button" onClick={() => onLogin(phone)}>Daxil ol</button>
              : <Link prefetch={false} href={authHref("/login", next)} onClick={event => loginViewClick(event, "login", next)}>Daxil ol</Link>}
            {onRecover
              ? <button type="button" onClick={() => onRecover(phone)}>Şifrəni unutmusunuz?</button>
              : <Link prefetch={false} href={authHref("/forgot-password", next)} onClick={event => { rememberRecoveryPhone(phone); loginViewClick(event, "forgot", next); }}>Şifrəni unutmusunuz?</Link>}
          </div>
        </div>}
        {onVerify && phoneField}
        <label className={styles.field}>
          <span>Şifrə</span>
          <span className={styles.inputWrap}>
            <LockKeyhole aria-hidden="true" size={19} />
            <input
              type={showPassword ? "text" : "password"}
              name="password" onChange={event => setPassword(event.target.value)}
              placeholder={onVerify ? "Ən azı 8 simvol" : "Şifrənizi daxil edin"}
              autoComplete="new-password"
              minLength={8} maxLength={1024}
              required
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

        <label className={styles.field}>
          <span>Şifrənin təkrarı</span>
          <span className={styles.inputWrap}>
            <LockKeyhole aria-hidden="true" size={19} />
            <input
              type={showRepeatPassword ? "text" : "password"}
              name="passwordRepeat" onChange={event => setRepeat(event.target.value)} aria-invalid={!!repeat && repeat !== password}
              placeholder={onVerify ? "Şifrəni təkrarlayın" : "Şifrənizi təkrar daxil edin"}
              autoComplete="new-password"
              minLength={8} maxLength={1024}
              required
            />
            <button
              type="button"
              className={styles.passwordToggle}
              onClick={() => setShowRepeatPassword((visible) => !visible)}
              aria-label={showRepeatPassword ? "Şifrəni gizlət" : "Şifrəni göstər"}
              aria-pressed={showRepeatPassword}
            >
              {showRepeatPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </span>
        </label>

        {!onVerify && <p className={styles.hint} aria-live="polite">{password.length < 8 ? "Ən azı 8 simvol daxil edin." : "Şifrənin uzunluğu uyğundur."}</p>}
        {repeat && repeat !== password && <p className={styles.validation} role="alert">Şifrələr eyni deyil.</p>}
      </div>
      {!onVerify && <div hidden={!details}>
        {nameFields}
        <button type="button" className={styles.stepBack} disabled={pending} onClick={() => { setError(""); setDetails(false); }}>Əvvəlki addım</button>
      </div>}
      {!showAccountPrompt && <button className={`${styles.submit} ${styles.registerSubmit}`} type="submit" disabled={pending}>
        {pending ? <LoadingSpinner size="inline" label="Qeydiyyat göndərilir"/> : details || onVerify ? "Qeydiyyatdan keç" : "Davam et"}
      </button>}
      <AuthFeedback error={error} onDismiss={() => setError("")}/>
      {!onLogin && !emailError && <div className={styles.register}>
        <span>Hesabınız var?</span>
        <Link prefetch={false} href={authHref("/login", next)} onClick={event => loginViewClick(event, "login", next)}>Daxil ol</Link>
      </div>}
    </AuthForm>
  );
}
