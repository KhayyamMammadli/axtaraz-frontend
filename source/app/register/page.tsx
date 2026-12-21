import { type AuthPageProps } from "@/features/auth/login-destination";
import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/register-form";
import styles from "@/features/auth/login.module.css";

export const metadata: Metadata = {
  title: "Qeydiyyat",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({ searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  return (
    <section className={`${styles.screen} ${styles.registerScreen}`} aria-label="Axtar.az qeydiyyat">
      <div className={styles.layout}>
        <div className={styles.panel}>
          <Link prefetch={false} href="/" className={styles.logo} aria-label="Axtar.az ana səhifə">
            <img src="/img/logo.svg" alt="axtar.az" />
          </Link>
          <h1>Qeydiyyat</h1>
          <p className={styles.subtitle}>Zəhmət olmasa qeydiyyat üçün məlumatları daxil edin</p>
          <RegisterForm next={typeof next === "string" ? next : null} />
        </div>
        <div className={styles.illustration}>
          <img
            src="/images/login-ship.webp"
            alt="Qırmızı yelkənli gəmidə dənizə baxan kapitan"
            className={styles.ship}
          />
        </div>
      </div>
    </section>
  );
}
