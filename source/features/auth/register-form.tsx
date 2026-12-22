"use client";

import { AuthForm } from "./auth-form";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/loading-spinner";
import { postAuth } from "./client-api";
import { AuthFeedback } from "./auth-feedback";
import { authHref } from "./login-destination";
import { loginViewClick } from "./login-modal-store";
import { rememberOtpChallenge } from "./otp-challenge";
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { resetPasswordError } from "./reset-password-validation";
import { formatMobileNumber, formattedPhoneInput, mobileNumberPattern } from "./phone";
import styles from "./login.module.css";

/** Lives in the login modal; `onDone` closes it before going to the number confirmation page */
export function RegisterForm({ next, onDone }: { next?: string | null; onDone: () => void }) {
  const router = useRouter();
  const [details, setDetails] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);
  const [phone,setPhone]=useState("");
  const [pending,setPending]=useState(false);
  const [error, setError] = useState("");
  const lock=useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;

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

    setError("");
    const issue = resetPasswordError(registration.password, registration.password_confirmation);
    if (issue) { setDetails(false); setError(issue); return; }
    if (!details) { setDetails(true); return; }
    if (!registration.name || !registration.last_name) {
      setError("Adınızı və soyadınızı daxil edin.");
      return;
    }
    lock.current = true;
    setPending(true);
    try {
      const result = await postAuth("register", registration);
      form.reset();
      rememberOtpChallenge(registration.mobile_number, result);
      onDone();
      router.push(authHref("/verify-otp", next));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Qeydiyyat xidməti ilə əlaqə qurulmadı.");
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  return (
    <AuthForm className={styles.form} onSubmit={handleSubmit} aria-busy={pending}>
      <p className={styles.hint}>{details ? "2 / 2 · Ad və soyad" : "1 / 2 · Əlaqə və şifrə"}</p>
      <div hidden={details}>
      <label className={styles.field}>
        <span>Mobil nömrə</span>
        <span className={styles.inputWrap}>
          <Phone aria-hidden="true" size={19} />
          <input type="tel" name="phone" autoComplete="tel-national" inputMode="tel" placeholder="(055) 000-00-00" required value={phone} pattern={mobileNumberPattern.source} title="(050) 000-00-00" onChange={event=>setPhone(formattedPhoneInput(event.currentTarget))}/>
        </span>
      </label>

      <label className={styles.field}>
        <span>E-poçt ünvanı</span>
        <span className={styles.inputWrap}>
          <Mail aria-hidden="true" size={19} />
          <input type="email" name="email" autoComplete="email" placeholder="hello@mail.com" required />
        </span>
      </label>

      <label className={styles.field}>
        <span>Şifrə</span>
        <span className={styles.inputWrap}>
          <LockKeyhole aria-hidden="true" size={19} />
          <input
            type={showPassword ? "text" : "password"}
            name="password" onChange={event => setPassword(event.target.value)}
            placeholder="Şifrənizi daxil edin"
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
            placeholder="Şifrənizi təkrar daxil edin"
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

      <p className={styles.hint} aria-live="polite">{password.length < 8 ? "Ən azı 8 simvol daxil edin." : "Şifrənin uzunluğu uyğundur."}</p>
      {repeat && repeat !== password && <p className={styles.validation} role="alert">Şifrələr eyni deyil.</p>}
      </div>
      {details && <>
      <label className={styles.field}>
        <span>Ad</span>
        <span className={styles.inputWrap}>
          <UserRound aria-hidden="true" size={19} />
          <input type="text" name="firstName" placeholder="Adınızı daxil edin" autoComplete="given-name" required />
        </span>
      </label>

      <label className={styles.field}>
        <span>Soyad</span>
        <span className={styles.inputWrap}>
          <UserRound aria-hidden="true" size={19} />
          <input type="text" name="lastName" placeholder="Soyadınızı daxil edin" autoComplete="family-name" required />
        </span>
      </label>

      <button type="button" className={styles.stepBack} disabled={pending} onClick={() => setDetails(false)}>Əvvəlki addım</button>
      </>}
      <button className={`${styles.submit} ${styles.registerSubmit}`} type="submit" disabled={pending}>
        {pending ? <LoadingSpinner size="inline" label="Qeydiyyat göndərilir"/> : details ? "Qeydiyyatdan keç" : "Davam et"}
      </button>
      <AuthFeedback error={error} onDismiss={() => setError("")}/>
      <div className={styles.register}>
        <span>Hesabınız var?</span>
        <Link prefetch={false} href={authHref("/login", next)} onClick={event => loginViewClick(event, "login", next)}>Daxil ol</Link>
      </div>
    </AuthForm>
  );
}
