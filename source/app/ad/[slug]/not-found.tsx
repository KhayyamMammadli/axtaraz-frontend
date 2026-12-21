"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { recoveryDestinations, searchReferrer } from "@/features/listings/listing-recovery";

export default function ListingNotFound() {
  const [last, setLast] = useState<string | null>(null);
  useEffect(() => {
    let search = null;
    try { search = sessionStorage.getItem("axtar:last-search"); } catch { /* Storage is optional. */ }
    setLast(search || searchReferrer(document.referrer, window.location.origin));
  }, []);
  return <section className="auth-page page-shell">
    <div className="auth-card">
      <span className="eyebrow">404 · Elan tapılmadı</span>
      <h1>Bu elan artıq əlçatan deyil</h1>
      <p>Elan silinmiş və ya müddəti bitmiş ola bilər.</p>
      <nav aria-label="Axtarışa davam et">
        {recoveryDestinations(last).map(({ href, label }, index) =>
          <p key={href}><Link prefetch={false} href={href} className={index === 0 ? "button-primary" : undefined}>{label}</Link></p>)}
        <Link prefetch={false} href="/">Ana səhifəyə qayıt</Link>
      </nav>
    </div>
  </section>;
}
