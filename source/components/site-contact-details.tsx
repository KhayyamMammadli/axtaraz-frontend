import { Mail, MapPin, Phone } from "lucide-react";
import { siteContact, socialLinks } from "./site-contact";

export function ContactDetails() {
  return (
    <address className="info-contacts">
      <a href={`mailto:${siteContact.email}`}>
        <span className="info-menu-icon"><Mail size={18} aria-hidden="true" /></span>
        <span><small>E-poçt</small><strong>{siteContact.email}</strong></span>
      </a>
      <a href={siteContact.telephone}>
        <span className="info-menu-icon"><Phone size={18} aria-hidden="true" /></span>
        <span><small>Telefon</small><strong>{siteContact.phone}</strong></span>
      </a>
      <div>
        <span className="info-menu-icon"><MapPin size={18} aria-hidden="true" /></span>
        <span><small>Ünvan</small><strong>{siteContact.address}</strong></span>
      </div>
    </address>
  );
}

export function SiteSocialLinks() {
  return (
    <nav className="info-socials" aria-label="Sosial şəbəkələr">
      {socialLinks.map(({ name, href, image }) => (
        <a key={name} href={href} target="_blank" rel="noreferrer" aria-label={name}>
          <img src={`/img/${image ?? name}.svg`} alt="" width="19" height="19" />
        </a>
      ))}
    </nav>
  );
}
