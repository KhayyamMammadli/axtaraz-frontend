import { ArrowUpRight, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import type { businessSocialLinks } from "./social-links";
import styles from "./business-profile.module.css";

function TikTok() {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
    <path d="M13 2h3.5A5.6 5.6 0 0 0 22 7.5V11a9 9 0 0 1-5.5-1.9v6.3A6.6 6.6 0 1 1 10 8.8v3.6a3 3 0 1 0 3 3z"/>
  </svg>;
}

const icons = { Instagram, TikTok, Facebook, LinkedIn: Linkedin, YouTube: Youtube, X: null };

export function SocialChannels({ links, onVisit, compact }: { compact?: boolean; onVisit?: (network: keyof typeof icons) => void; links: ReturnType<typeof businessSocialLinks> }) {
  if (!links.length) return null;
  return <nav className={compact ? styles.quickSocials : styles.socialLinks} aria-label="Biznesin sosial şəbəkələri">
    {!compact && <h3>Sosial şəbəkələr</h3>}
    <div>{links.map(({ label, href }) => {
      const Icon = icons[label];
      return <a key={label} aria-label={label} title={label} onClick={() => onVisit?.(label)} href={href} target="_blank" rel="noopener noreferrer">
        {Icon && <Icon size={19} aria-hidden="true"/>}{(!compact || links.length === 1 || !Icon) && label}{!compact && <ArrowUpRight size={15} aria-hidden="true"/>}
      </a>;
    })}</div>
  </nav>;
}
