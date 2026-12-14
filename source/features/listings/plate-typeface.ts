import localFont from "next/font/local";

// DINish v4.007 is a DIN-inspired typeface licensed under the SIL Open Font License.
export const plateTypeface = localFont({
  src: "./fonts/DINish-SemiBold.woff2",
  weight: "600",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Arial", "sans-serif"],
  preload: false,
});
