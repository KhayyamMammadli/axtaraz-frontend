import { ArrowUpRight, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import type { businessSocialLinks } from "./social-links";
import styles from "./business-profile.module.css";

function TikTok() {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
    <path d="M13 2h3.5A5.6 5.6 0 0 0 22 7.5V11a9 9 0 0 1-5.5-1.9v6.3A6.6 6.6 0 1 1 10 8.8v3.6a3 3 0 1 0 3 3z"/>
  </svg>;
}

const icons = { Instagram, TikTok, Facebook, LinkedIn: Linkedin, YouTube: Youtube, X: null };
type Label = keyof typeof icons;

/**
 * links: accounts with their address. hidden: accounts the public api hides until "göstər" (contacts/reveal);
 * they are buttons that call onReveal, which loads them and opens the account.
 */
export function SocialChannels({ links, hidden = [], onReveal, onVisit, compact }: {
  compact?: boolean;
  onVisit?: (network: Label) => void;
  links: ReturnType<typeof businessSocialLinks>;
  hidden?: Label[];
  onReveal?: (network: Label) => void;
}) {
  const locked = onReveal ? hidden.filter(label => !links.some(link => link.label === label)) : [];
  const count = links.length + locked.length;
  if (!count) return null;
  const content = (label: Label) => {
    const Icon = icons[label];
    return <>{Icon && <Icon size={19} aria-hidden="true"/>}{(!compact || count === 1 || !Icon) && label}{!compact && <ArrowUpRight size={15} aria-hidden="true"/>}</>;
  };
  return <nav className={compact ? styles.quickSocials : styles.socialLinks} aria-label="Biznesin sosial şəbəkələri">
    {!compact && <h3>Sosial şəbəkələr</h3>}
    <div>
      {links.map(({ label, href }) => <a key={label} aria-label={label} title={label} onClick={() => onVisit?.(label)} href={href} target="_blank" rel="noopener noreferrer">
        {content(label)}
      </a>)}
      {locked.map(label => <a key={label} role="button" tabIndex={0} style={{ cursor: "pointer" }} aria-label={label + " · göstər"} title={label}
        onClick={() => onReveal?.(label)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onReveal?.(label); } }}>
        {content(label)}
      </a>)}
    </div>
  </nav>;
}
