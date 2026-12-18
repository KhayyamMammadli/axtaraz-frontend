import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/features/listings/product-detail";
import { SampleArtwork } from "@/features/listings/sample-artwork";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { getLocalSampleDetail, getLocalSamples } from "@/features/search/local-samples";

export const metadata: Metadata = {
  title: "Sınaq elanı",
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export default async function SampleAd({ params }: { params: Promise<{ slug: string }> }) {
  if (!localSamplesEnabled()) notFound();
  const { slug } = await params;
  const item = getLocalSampleDetail(slug);
  if (!item) notFound();
  const fields = item.formFieldValues ?? {};
  const specs = [{ label: "Elan sahibi", value: item.sellerType === "business" ? "Biznes" : "Fərdi" }];
  if (fields[8] !== undefined) specs.push({ label: "Vəziyyət", value: Number(fields[8]) === 1 ? "Yeni" : "İşlənmiş" });
  if (fields[9] !== undefined) specs.push({ label: "Çatdırılma", value: Number(fields[9]) === 1 ? "Var" : "Yoxdur" });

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
      listing={{ ...item, samplePricePoints, price: item.priceAmount === 0 ? "" : item.price, specs,
        breadcrumb: [{ id: categoryId, title: item.categoryName }] }}
      sample={{ artwork: item.registrationPlate || item.mobileNumber ? null : <SampleArtwork categoryId={categoryId}/> }}
      related={getLocalSamples(item.categoryId).filter(row => row.id !== item.id).slice(0, 20)}
    />
  );
}
