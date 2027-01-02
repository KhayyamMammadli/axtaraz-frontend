import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { specSearchLinks } from "@/features/listings/spec-search";
import { ProductDetail } from "@/features/listings/product-detail";
import { SampleArtwork } from "@/features/listings/sample-artwork";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { sampleCatalog } from "@/features/search/sample-catalog";
import { productSpecs } from "@/features/listings/product-detail-specs";
import { productFacts } from "@/features/listings/product-detail-facts";
import { sampleSeller } from "@/features/listings/sample-seller";

export const metadata: Metadata = {
  title: "Sınaq elanı",
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export default async function SampleAd({ params }: { params: Promise<{ slug: string }> }) {
  if (!localSamplesEnabled()) notFound();
  const { slug } = await params;
  const catalog = await sampleCatalog();
  const item = catalog.find(row => row.slug === slug);
  if (!item) notFound();
  const { seller } = sampleSeller(item, catalog);
  const fields = Object.entries(item.formFieldValues ?? {}).map(([field_id, value]) => ({ field_id, value }));
  const declared = await productSpecs(item.categoryId, item.title, fields);
  const specs = productFacts(item.categoryId, item.title, item.description ?? "", declared, item.adType ?? "offer");
  const descriptionFacts = specs.filter(fact => !declared.includes(fact)).map(fact => fact.label);
  const categoryId = Number(item.categoryId);
  const samplePrices: Record<string, number[]> = {
    "sample-57-1": [19200, 19600, 18500],
    "sample-57-2": [22900, 22400],
    "sample-79-1": [250, 290, 275],
    "sample-79-2": [180000, 190000],
  };
  const amounts = samplePrices[slug];
  const samplePricePoints = amounts && item.priceAmount
    ? [...amounts, item.priceAmount].map((amount, index) => ({
      amount, at: Date.UTC(2026, 11, 16 - (amounts.length - index) * (30 / amounts.length)),
    })) : undefined;
  return (
    <ProductDetail
      key={item.id}
      specLinks={specSearchLinks({ ...item, specs })}
      listing={{ ...item, seller, descriptionFacts, samplePricePoints, price: item.priceAmount === 0 ? "" : item.price, specs,
        breadcrumb: [{ id: categoryId, title: item.categoryName }] }}
      sample={{ artwork: item.registrationPlate || item.mobileNumber ? null : <SampleArtwork categoryId={categoryId}/> }}
      related={catalog.filter(row => row.categoryId === item.categoryId && row.id !== item.id).slice(0, 20)}
    />
  );
}
