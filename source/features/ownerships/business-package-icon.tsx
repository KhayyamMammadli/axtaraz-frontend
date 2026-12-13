import { Package } from "lucide-react";
import type { BusinessPackageTier } from "./business-plans";

const marks = {
  start: (
    <>
      <path d="M5 11.5v8h14v-8M3.5 10.5 5 5h14l1.5 5.5M3.5 10.5c1.3 1.7 3 1.7 4.25 0 1.3 1.7 2.95 1.7 4.25 0 1.3 1.7 2.95 1.7 4.25 0 1.25 1.7 2.95 1.7 4.25 0" />
      <path d="M10 19.5V15h4v4.5" />
    </>
  ),
  business: (
    <>
      <path d="M3.5 20h17M5.5 20V6l13-2v16M10.5 20v-4h3v4" />
      <path d="M9 9h1m4 0h1m-6 3h1m4 0h1" />
    </>
  ),
  premium: (
    <>
      <path d="M3 20h18M4.5 20V9l5.5-2.5M10 20V5l5-2.5L20 6v14" />
      <path d="M10 14H4.5m10-6h1m-1 3.5h1m-1 3.5h1" />
    </>
  ),
};

export function BusinessPackageIcon({ tier, size = 24 }: { tier?: BusinessPackageTier; size?: number }) {
  if (!tier) return <Package size={size} aria-hidden="true" />;

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      data-business-package-icon={tier}>
      {marks[tier]}
    </svg>
  );
}
