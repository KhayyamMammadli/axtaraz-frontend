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
  return (
    <ProductDetail
      key={item.id}
      listing={{ ...item, price: item.priceAmount === 0 ? "" : item.price, specs,
        breadcrumb: [{ id: categoryId, title: item.categoryName }] }}
      sample={{ artwork: item.registrationPlate || item.mobileNumber ? null : <SampleArtwork categoryId={categoryId}/> }}
      related={getLocalSamples(item.categoryId).filter(row => row.id !== item.id).slice(0, 20)}
    />
  );
}
