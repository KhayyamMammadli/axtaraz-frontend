"use client";

import { useState } from "react";
import Link from "next/link";
import { Geist } from "next/font/google";
import styles from "./business-landing.module.css";
import { businessPlanLook, planPrice } from "./business-plans";
import { BusinessPackageIcon } from "./business-package-icon";
import { featureLabel, formatAzn } from "@/features/payments/api";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { LoadingSpinner } from "@/components/loading-spinner";

// Ə/ə (U+018F/U+0259) live in the latin-ext subset; without a loaded webfont they fall back to another font.
const geist = Geist({ subsets: ["latin", "latin-ext"], display: "swap" });
const faqs = [
  ["Biznes yaratmaq nə qədər çəkir?", "Məlumatları doldurduqdan sonra səhifəniz qısa müddətdə aktiv olur."],
  ["Ödənişi necə edə bilərəm?", "Ödəniş kart və ya uyğun ödəniş üsulu ilə edilə bilər."],
  ["Paket dəyişmək mümkündür?", "Bəli, daha sonra paketi yüksəldə bilərsiniz."],
  ["Sonradan paketi dəyişə bilərəm?", "Bəli, istənilən vaxt yeni paket seçmək mümkündür."],
  ["Subdomain nədir?", "Biznesiniz üçün ayrıca qısa ünvan yaradılır."],
  ["Texniki dəstək necə olur?", "Suallarınız üçün komandamız sizə kömək edir."],
];
function Icon({ code, className = "" }: { code: string; className?: string }) { return <span aria-hidden="true" className={`${styles.icon} ${className}`}>{code}</span>; }
export function BusinessLanding() {
  const [period, setPeriod] = useState(30);
  const [selected, setSelected] = useState("business");
  // Packages, prices per period and features (own + inherited from the parent packages) come from the API
  const { plans, loading, error, retry } = useBusinessPackages();
  const periods = [...new Set(plans.flatMap(plan => plan.prices.map(price => price.days)))].sort((a, b) => a - b);
  const chosen = plans.find(plan => plan.slug === selected) ?? plans[0];
  return<div className={`page-shell ${styles.page} ${geist.className}`} data-business-landing>
    <section className={styles.hero}>
      <div className={styles.intro}><div className={styles.brandRow}><Link href="/" className={styles.brand}><img src="/img/logo.svg" alt="axtar.az"/></Link><span className={styles.chip}>BİZNES SƏHİFƏSİ</span></div>
        <h1>Biznesinizi <span>Axtar.az</span>-da yaradın</h1>
        <p>Öz biznes səhifənizi yaradın, məhsul və xidmətlərinizi nümayiş etdirin, daha çox müştəri əldə edin və satışlarınızı artırın.</p>
        <ul className={styles.checks}>{["Daha çox müştəri və görünürlük","Güvənli və peşəkar imic","Sadə idarəetmə paneli","Reklam və tanıtım imkanları","7/24 texniki dəstək"].map(text => <li key={text}><Icon code={"\uf058"}/>{text}</li>)}</ul>
      </div>
      <img className={styles.heroImage} src="/images/biznes-mockup.webp" alt="Axtar.az biznes səhifəsinin kompüter və telefonda görünüşü"/>
    </section>
    <section className={styles.main}>
      <div className={styles.packages}><h2>BİZNES PAKETLƏRİ</h2>
        <div className={styles.periods} role="group" aria-label="Paket müddəti seçimi">{periods.map(value => <button type="button" key={value} aria-pressed={period === value} className={period === value ? styles.activePeriod : ""} onClick={() => setPeriod(value)}>{value} gün</button>)}</div>
        {loading ? <LoadingSpinner label="Paketlər yüklənir"/> : error ? <p role="alert">{error} <button type="button" onClick={retry}>Yenidən cəhd et</button></p> : null}
        <div className={styles.cards}>{plans.map(plan => {
          const look = businessPlanLook(plan), price = planPrice(plan, period), parent = plans.find(item => item.id === plan.parent_id);
          const active = chosen?.id === plan.id, check = String.fromCharCode(0xf00c);
          // A package with a parent lists only what it adds or changes; the rest is "everything of the parent"
          const features = plan.features.filter(feature => !(feature.value_type === "boolean" && feature.value !== "1") && !(parent && feature.inherited));
          return <article key={plan.id} className={`${styles.card} ${active ? styles.selected : ""}`} style={{"--plan-color":look.color} as React.CSSProperties}>
          {look.badge && <span className={styles.badge}>{look.badge}</span>}
          {active && <span className={styles.selectedLabel}>Seçilmiş paket</span>}
          <h3>{plan.title}</h3><div className={styles.price}><strong>{price ? `${formatAzn(price)} AZN` : "—"}</strong><span>/ {period} gün</span></div>
          <div className={styles.planIcon}><BusinessPackageIcon tier={look.tier} size={36}/></div>
          <ul>{parent && <li><Icon code={check}/>{parent.title} paketin bütün imkanları</li>}{features.map(feature => <li key={feature.feature_id}><Icon code={"\uf00c"}/>{featureLabel(feature)}</li>)}</ul>
          <button type="button" aria-pressed={active} disabled={!price} onClick={() => setSelected(plan.slug)}>{active ? "Seçildi" : "Seç"}</button>
        </article>;
        })}</div>
      </div>
      <aside className={styles.faq}><h2>TEZ-TEZ VERİLƏN SUALLAR</h2>{faqs.map(([question,answer]) => <details key={question}><summary>{question}<Icon code={"\uf107"}/></summary><p>{answer}</p></details>)}
        <div className={styles.help}><div><Icon code={"\uf4ad"}/></div><h3>Daha çox sualınız var?</h3><p>Bizə yazın, kömək edək.</p><a href="https://axtar.az/contact">Bizə yazın</a></div>
      </aside>
    </section>
    <section className={styles.cta}><img src="/img/imglog.png" alt="Biznes sahiblərinin rəyləri" loading="lazy"/><div><h2>Artıq 1000+ biznes Axtar.az-da!</h2><p>Siz də indi qoşulun, biznesinizi internetdə böyüdün, daha çox müştəriyə çatın.</p></div><Link href={`/ownerships/create/details?package=${encodeURIComponent(chosen?.slug ?? selected)}&period=${period}`}>Biznes yarat <Icon code={"\uf061"}/></Link></section>
    <section className={styles.benefits}>{[["\uf1ad","Sürətli aktivləşdirmə","1 saat ərzində"],["\uf3ed","Təhlükəsiz ödəniş","100% qorunur"],["\uf017","Daimi dəstək","Hər gün 09:00 - 18:00"],["\uf0a1","Reklam dəstəyi","Meta reklam təlimatı və dəstək"]].map(([icon,title,text]) => <div key={title}><div><Icon code={icon}/></div><section><h3>{title}</h3><p>{text}</p></section></div>)}</section>
  </div>;
}
