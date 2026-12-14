"use client";

import { SearchMark } from "@/components/search-mark";
import { useState } from "react";
import Link from "next/link";
import { MapPin, Mail, Phone, Tag, CircleAlert } from "lucide-react";
import { AD_TYPES } from "@/features/listings/ad-types";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";

const socialNetworks = ["Facebook", "Instagram", "Linkedin", "WhatsApp"];
const listingTypes = [{ id: AD_TYPES.OFFER, label: "Təklif edilir", icon: Tag }, { id: AD_TYPES.WANTED, label: "Axtarılır", icon: SearchMark }, { id: AD_TYPES.LOST, label: "İtkin", icon: CircleAlert }];

export function SiteFooter() {
  const [activeType, setActiveType] = useState<string>(AD_TYPES.OFFER);
  // Top level categories of api.axtar.az: the search of a category id also shows the ads of its sub categories
  const categories = useBusinessOptions("categories");
  const perColumn = Math.max(1, Math.ceil(categories.options.length / 4));
  const columns = Array.from({ length: Math.ceil(categories.options.length / perColumn) }, (_, index) => categories.options.slice(index * perColumn, (index + 1) * perColumn));
  return (
    <footer className="site-footer">
      <div className="footer-inner page-shell-wide">
        <div className="footer-brand-col">
          <Link href="/" className="brand footer-brand">
            <img src="/img/logo.svg" alt="axtar.az" />
          </Link>
          <p>Azərbaycanın ən yeni, ən sərfəli və ən yenilikçi elan platforması.</p>
          <div className="footer-contact">
            <span className="footer-contact-icon"><Mail size={19} /></span>
            <span><small>Email:</small><a href="mailto:support@axtar.az">support@axtar.az</a></span>
          </div>
          <div className="footer-contact">
            <span className="footer-contact-icon"><Phone size={19} /></span>
            <span><small>Nömrə:</small><a href="tel:+9945554444">+9945554444</a></span>
          </div>
          <div className="footer-contact">
            <span className="footer-contact-icon"><MapPin size={19} /></span>
            <span><small>Ünvan:</small><b>Baku city</b></span>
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
            {columns.map((column, index) => (
              <div key={index}>
                {column.map((category) => (
                  <Link key={category.value} href={`/full-search?${new URLSearchParams({ category: category.value, type: activeType })}`}>
                    {category.label}<b aria-hidden="true">›</b>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="footer-apps">
          <h2>Sosial şəbəkələr</h2>
          <div className="footer-socials">
            {socialNetworks.map((network) => (
              <a key={network} href="/" aria-label={network}>
                <img src={`/img/${network}.svg`} alt={network} />
              </a>
            ))}
          </div>
          <h2>Mobil tətbiq</h2>
          <div className="store-badges">
            <span><small>Download on the</small><b><i aria-hidden="true"></i> App Store</b></span>
            <span><small>GET IT ON</small><b><i aria-hidden="true">▶</i> Google Play</b></span>
          </div>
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
        <span>© Müəllif hüquqları qorunur 2026</span>
        <img src="/img/payment-item.svg" alt="Ödəniş üsulları" />
      </div>
    </footer>
  );
}
