import { PremiumCrown } from "./premium-crown";
import "./listing-level-icon.css";

const labels = { premium: "Premium", vip: "VIP", urgent: "Təcili" };
type ListingLevel = keyof typeof labels;

const glyphs = { vip: "\uf3a5", urgent: "\uf0e7" };

export function isListingLevel(value?: string): value is ListingLevel {
  return value === "premium" || value === "vip" || value === "urgent";
}

export function ListingLevelIcon({ level }: { level: ListingLevel }) {
  const className = level === "premium" ? "listing-crown" : `listing-service-icon--${level}`;
  return (
    <span className={`listing-service-icon ${className}`} role="img" aria-label={labels[level]}>
      {level === "premium" ? <PremiumCrown /> : glyphs[level]}
    </span>
  );
}
