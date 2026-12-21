import { authHref, type AuthPageProps } from "@/features/auth/login-destination";
import type { Metadata } from "next";
import Link from "next/link";
import { VerifyOtpStep } from "@/features/auth/verify-otp-step";
import styles from "@/features/auth/login.module.css";

export const metadata: Metadata = { title: "Nömrəni təsdiqlə", robots: { index: false, follow: false } };

export default async function VerifyOtpPage({ searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  return <section className={styles.screen} aria-label="Mobil nömrənin təsdiqi">
    <div className={styles.layout}>
      <div className={styles.panel}>
        <Link prefetch={false} href="/" className={styles.logo} aria-label="Axtar.az ana səhifə"><img src="/img/logo.svg" alt="axtar.az"/></Link>
        <h1>Nömrəni təsdiqlə</h1>
        <p className={styles.subtitle}>Mobil nömrənizə göndərilən altı rəqəmli kodu daxil edin.</p>
        <VerifyOtpStep/>
        <div className={styles.register}><Link prefetch={false} href={authHref("/login", next)}>Girişə qayıt</Link></div>
      </div>
      <div className={styles.illustration}><img src="/images/login-ship.webp" alt="Qırmızı yelkənli gəmidə kapitan" className={styles.ship}/></div>
    </div>
  </section>;
}
