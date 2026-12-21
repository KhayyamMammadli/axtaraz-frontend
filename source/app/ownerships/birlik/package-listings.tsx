"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { highlights, includedBenefits, plans } from "./plans";
import symbol from "./symbol.png";
import styles from "./birlik.module.css";

function closePackage() {
  const url = new URL(window.location.href);
  url.searchParams.delete("paket");
  window.history.replaceState(null, "", url);
}

function PackageDialog() {
  const selection = useSearchParams().get("paket");
  const index = plans.findIndex((_, i) => String(i + 1) === selection);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, [index]);

  if (index < 0) return null;
  return <dialog ref={dialog} className={styles.packageDialog} aria-labelledby="package-title"
    onCancel={closePackage} onClick={event => { if (event.target === event.currentTarget) closePackage(); }}>
    <header>
      <div>
        <h2 id="package-title">{plans[index]}</h2>
        <p>Birlik İş Adamları Cəmiyyəti · İllik üzvlük</p>
      </div>
      <button type="button" aria-label="Bağla" onClick={closePackage}><X size={20}/></button>
    </header>
    <ul tabIndex={0} aria-label="Üzvlük imkanları">
      {includedBenefits(index).map(({ title, value }) =>
        <li key={title}>
          <span>{title}</span>
          {value === true ? <Check size={17} aria-label="Daxildir"/> : <strong>{value}</strong>}
        </li>)}
    </ul>
    <footer><a href="#business-contact" onClick={closePackage}>Əlaqə saxla <ArrowRight size={16}/></a></footer>
  </dialog>;
}

export function PackageListings() {
  return <>
    <div className={styles.packages}>
      {plans.map((plan, index) =>
        <article key={plan}>
          <a href={`?paket=${index + 1}`} aria-haspopup="dialog" aria-label={`${plan} · Üzvlük şərtləri`}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              const url = new URL(window.location.href);
              url.searchParams.set("paket", String(index + 1));
              window.history.pushState(null, "", url);
            }}>
            <h3>{plan}<img src={symbol.src} alt=""/></h3>
            <ul>{highlights.map(row =>
              <li key={row[0]}><span>{row[0]}</span><strong>{row[index + 1]}</strong></li>)}</ul>
            <span className={styles.more}>Ətraflı <ArrowRight size={16} aria-hidden="true"/></span>
          </a>
        </article>)}
    </div>
    <Suspense fallback={null}><PackageDialog/></Suspense>
  </>;
}
