"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function NotFound() {
  const [last, setLast] = useState("");
  useEffect(() => {
    try {
      const path = sessionStorage.getItem("axtar:last-search");
      if (path && /^\/(full-search|ownerships|posts)(?:\?|$)/.test(path)) setLast(path);
    } catch { /* storage can be disabled */ }
  }, []);
  return <section className="auth-page page-shell"><div className="auth-card"><span className="eyebrow">404 · Səhifə tapılmadı</span><h1>Axtardığınız səhifə yoxdur</h1><p>Link dəyişmiş və ya elan artıq mövcud olmaya bilər.</p><p><Link prefetch={false} href={last || "/full-search"}>{last ? "Son axtarışa qayıt" : "Elanlara bax"}</Link></p><Link prefetch={false} href="/" className="button-primary">Ana səhifəyə qayıt</Link></div></section>;
}
