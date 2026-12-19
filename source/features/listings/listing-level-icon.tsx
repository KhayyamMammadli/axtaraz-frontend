import { Zap } from "lucide-react";
import { PremiumCrown } from "./premium-crown";
import { VipGem } from "./vip-gem";
import "./listing-level-icon.css";

const labels = { premium: "Premium", vip: "VIP", urgent: "Təcili" };
type ListingLevel = keyof typeof labels;

export function isListingLevel(value?: string): value is ListingLevel {
  return value === "premium" || value === "vip" || value === "urgent";
}

// SVG icons sized by the font size of .listing-service-icon (no icon font)
export function ListingLevelIcon({ level }: { level: ListingLevel }) {
  const className = level === "premium" ? "listing-crown" : `listing-service-icon--${level}`;
  return (
    <span className={`listing-service-icon ${className}`} role="img" aria-label={labels[level]}>
      {level === "premium" ? <PremiumCrown /> : level === "vip" ? <VipGem /> : <Zap size="1em" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />}
    </span>
  );
}
