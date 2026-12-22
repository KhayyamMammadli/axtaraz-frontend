import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "./globals.css";
import { FavoriteErrorToast } from "@/features/favorites/favorite-error-toast";
import { FavoriteTray } from "@/features/favorites/favorite-tray";
import { SearchDirectoryProvider } from "@/components/search-directory";
import { searchDirectory } from "@/features/search/search-directory";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PaymentReturn } from "@/features/payments/payment-return";
import { RealtimeBridge } from "@/features/realtime/realtime-bridge";
import { SupportButton } from "@/features/support/support-button";
import { SideBanners } from "@/features/banners/side-banners";
import { YandexMetrica } from "@/features/analytics/yandex-metrica";
import { LoginModal } from "@/features/auth/login-modal";
import { RouteProgress } from "@/components/route-progress";
import { serverPublicEndpoints } from "@/features/public-endpoints";

const siteUrl = "https://axtar.az";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Axtar.az — Azərbaycanın elan platforması", template: "%s | Axtar.az" },
  description: "Axtar.az-da yeni və işlənmiş məhsullar, xidmətlər, daşınmaz əmlak və biznes elanlarını axtarın. Alış-verişinizi rahatlıqla edin.",
  applicationName: "Axtar.az",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "az_AZ",
    siteName: "Axtar.az",
    title: "Axtar.az — Azərbaycanın elan platforması",
    description: "Elanlar, bizneslər və faydalı bloqlar bir ünvanda.",
    url: siteUrl,
  },
  twitter: { card: "summary_large_image", title: "Axtar.az — Azərbaycanın elan platforması", description: "Elanlar, bizneslər və faydalı bloqlar bir ünvanda." },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Axtar.az",
  url: siteUrl,
  logo: "https://axtar.az/img/logo.svg",
  areaServed: { "@type": "Country", name: "Azerbaijan" },
  sameAs: ["https://www.instagram.com/axtar.az/"],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Axtar.az",
  url: siteUrl,
  inLanguage: "az",
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${siteUrl}/full-search?title={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Addresses the browser calls directly (features/public-endpoints.ts)
  const endpoints = serverPublicEndpoints();
  return (
    <html lang="az" data-scroll-behavior="smooth" data-api-url={endpoints.api} data-search-url={endpoints.search} data-vision-url={endpoints.vision}>
      <body>
        {/* Top 3px loading line: first page load and every route change */}
        <RouteProgress />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
        <SearchDirectoryProvider directory={searchDirectory()}><SiteHeader /></SearchDirectoryProvider>
        <FavoriteErrorToast />
        {/* The blurred box at the bottom that every heart / "İzlə" click throws the item's picture into */}
        <FavoriteTray />
        {/* Status of a payment the customer came back with from the payment center (?payment=<id>) */}
        <Suspense fallback={null}><PaymentReturn /></Suspense>
        <main>{children}</main>
        {/* Web left / right banners of the panel (wide desktop windows only) */}
        <SideBanners />
        <SiteFooter />
        {/* App-wide user websocket (signed-in customers) and the floating support button */}
        <RealtimeBridge />
        <SupportButton />
        <LoginModal />
        {/* Page views for Yandex Metrica (axtar.az only, not localhost) */}
        <YandexMetrica />
      </body>
    </html>
  );
}
