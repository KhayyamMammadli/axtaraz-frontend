"use client";
import { siteContact, socialLinks } from "./site-contact";

import styles from "./site-footer.module.css";
import { EcosystemLinks } from "./ecosystem-links";
import { SearchMark } from "@/components/search-mark";
import { useState } from "react";
import Link from "next/link";
import { MapPin, Mail, Phone, Tag, CircleAlert } from "lucide-react";
import { AD_TYPES } from "@/features/listings/ad-types";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";

const listingTypes = [{ id: AD_TYPES.OFFER, label: "Təklif edilir", icon: Tag }, { id: AD_TYPES.WANTED, label: "Axtarılır", icon: SearchMark }, { id: AD_TYPES.LOST, label: "İtkin", icon: CircleAlert }];

// Monochrome store marks from Simple Icons (apple and googleplay).
const stores = [
  { name: "App Store", icon: "store-apple", url: process.env.NEXT_PUBLIC_APP_STORE_URL?.trim(), origin: "https://apps.apple.com/" },
  { name: "Google Play", icon: "store-google-play", url: process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL?.trim(), origin: "https://play.google.com/" },
];

function AppStores() {
  return (
    <div className={styles.stores} role="group" aria-label="Axtar.az mobil tətbiqi">
      {stores.map(({ name, icon, url, origin }) => {
        const href = url?.startsWith(origin) ? url : undefined;
        const label = (
          <>
            <img src={`/img/${icon}.svg`} width="23" height="23" alt="" />
            {name}
          </>
        );
        return href
          ? <a key={name} className={styles.badge} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
          : <span key={name} className={styles.badge}>{label}</span>;
      })}
    </div>
  );
}

export function SiteFooter() {
  const [activeType, setActiveType] = useState<string>(AD_TYPES.OFFER);
  // Top level categories of api.axtar.az: the search of a category id also shows the ads of its sub categories
  const categories = useBusinessOptions("categories");
  const perColumn = Math.max(1, Math.ceil(categories.options.length / 4));
  const columns = Array.from({ length: Math.ceil(categories.options.length / perColumn) }, (_, index) => categories.options.slice(index * perColumn, (index + 1) * perColumn));
  return (
    <footer className={"site-footer " + styles.footer}>
      <div className="footer-inner page-shell-wide">
        <div className="footer-brand-col">
          <Link href="/" className="brand footer-brand">
            <img src="/img/logo.svg" alt="axtar.az" width={191} height={40} />
          </Link>
          <p>Elanlar, bizneslər və faydalı bloqlar bir ünvanda.</p>
          <div className="footer-contact">
            <span className="footer-contact-icon"><Mail size={19} /></span>
            <span><small>E-poçt:</small><a href={`mailto:${siteContact.email}`}>{siteContact.email}</a></span>
          </div>
          <div className="footer-contact">
            <span className="footer-contact-icon"><Phone size={19} /></span>
            <span><small>Telefon:</small><a href={siteContact.telephone}>{siteContact.phone}</a></span>
          </div>
          <div className="footer-contact">
            <span className="footer-contact-icon"><MapPin size={19} /></span>
            <span><small>Ünvan:</small><b>{siteContact.address}</b></span>
          </div>
        </div>

        <div className="footer-category-col">
          <div className="footer-type-tabs" role="tablist" aria-label="Elan növü">
            {listingTypes.map(({ id, label, icon: Icon }, index) => <button key={id} id={`footer-tab-${id}`} type="button" role="tab" aria-selected={activeType === id} aria-controls="footer-category-panel" tabIndex={activeType === id ? 0 : -1} className={activeType === id ? "active" : ""} onClick={() => setActiveType(id)} onKeyDown={event => {
              let next = index;
              if (event.key === "ArrowRight") next = (index + 1) % listingTypes.length;
              else if (event.key === "ArrowLeft") next = (index - 1 + listingTypes.length) % listingTypes.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = listingTypes.length - 1;
              else return;
              event.preventDefault(); setActiveType(listingTypes[next].id); document.getElementById(`footer-tab-${listingTypes[next].id}`)?.focus();
            }}><Icon size={20}/>{label}</button>)}
          </div>
          <div id="footer-category-panel" className="footer-categories" role="tabpanel" aria-labelledby={`footer-tab-${activeType}`}>
            {categories.loading && <span role="status">Kateqoriyalar yüklənir…</span>}
            {categories.error && <button type="button" onClick={categories.retry}>Kateqoriyaları yenidən yüklə</button>}
            {!categories.loading && !categories.error && !columns.length &&
              <Link href={`/full-search?type=${activeType}`}>Bütün elanlar</Link>}
            {columns.map((column, index) => (
              <div key={index}>
                {column.map((category) => (
                  <Link key={category.value} href={`/full-search?${new URLSearchParams({ category: category.value, type: activeType })}`}>
                    {category.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.links}>
          <EcosystemLinks placement="footer" />
          <AppStores />
          <nav className="footer-socials" aria-label="Sosial şəbəkələr">
            {socialLinks.map(({ name, href, image }) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name}>
                <img src={`/img/${image ?? name}.svg`} alt="" />
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="footer-disclaimer page-shell-wide">
        <CircleAlert size={27} fill="currentColor" aria-hidden="true" />
        <div>
          <strong>Axtar.az elanların məzmununa görə məsuliyyət daşımır.</strong>
          <span>Satıcı ilə alıcı arasında baş verən razılaşmalara görə sayt məsuliyyət daşımır.</span>
        </div>
      </div>

      <div className="footer-bottom page-shell-wide">
        <span>
          © {new Date().getFullYear()} Axtar.az - created by{" "}
          <a href="https://gentense.com/" target="_blank" rel="noopener noreferrer">gentense.com</a>
        </span>
      </div>
    </footer>
  );
}
