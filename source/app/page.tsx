import type { Metadata } from "next";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { HomePage } from "@/features/home/home-page";

// Rendered on every request from the Redis cache (never prerendered at build: the cache is flushed on every change)
export const dynamic = "force-dynamic";

const title = "Axtar.az — Elanlar və biznes səhifələri";
const description = "Avtomobil, ev, elektronika və xidmət elanlarını axtarın. Bizneslərin təkliflərinə baxın, satıcılarla əlaqə saxlayın və öz elanınızı yerləşdirin.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "az_AZ", siteName: "Axtar.az", url: "/", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ preview?: string; feed?: string }> }) {
  const params = await searchParams;
  const showNumberPreview = localSamplesEnabled() && params.preview === "nomre-kartlari";
  const showDiscountPreview = localSamplesEnabled() && params.preview === "endirimler";
  const feed = params.feed;
  const tab = showNumberPreview ? "premium" : showDiscountPreview ? "sale"
    : feed === "latest" || feed === "vip" || feed === "sale" ? feed : "premium";
  return <HomePage showNumberPreview={showNumberPreview} showDiscountPreview={showDiscountPreview} tab={tab} />;
}
