import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { SampleArtwork } from "@/features/listings/sample-artwork";
import { MobileNumberPreview } from "@/features/listings/mobile-number-preview";
import { getLocalSamples } from "@/features/search/local-samples";
import styles from "./sample.module.css";

export const metadata: Metadata = {
  title: "Sınaq elanı",
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export default async function SampleAd({ params }: { params: Promise<{ slug: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { slug } = await params;
  const item = getLocalSamples().find(sample => sample.slug === slug);
  if (!item) notFound();
  const fields = item.formFieldValues ?? {};
  return (
    <div className={styles.page}>
      <Link className={styles.back} href={`/full-search?category=${item.categoryId}`} prefetch={false}>
        <ChevronLeft size={18} aria-hidden />{item.categoryName}
      </Link>
      <article className={styles.card}>
        <div className={styles.picture}>
          {item.mobileNumber ? <MobileNumberPreview number={item.mobileNumber} />
            : <SampleArtwork categoryId={Number(item.categoryId)} />}
        </div>
        <div className={styles.content}>
          <span className={styles.badge}>Sınaq elanı</span>
          <h1>{item.title}</h1>
          {item.priceAmount !== 0 && <strong className={styles.price}>{item.price}</strong>}
          <p>{item.description}</p>
          <dl>
            <dt>Şəhər</dt><dd>{item.location}</dd>
            <dt>Elan sahibi</dt><dd>{item.sellerType === "business" ? "Biznes" : "Fərdi"}</dd>
            {fields[8] !== undefined && <><dt>Vəziyyət</dt><dd>{fields[8] ? "Yeni" : "İşlənmiş"}</dd></>}
            {fields[9] !== undefined && <><dt>Çatdırılma</dt><dd>{fields[9] ? "Var" : "Yoxdur"}</dd></>}
          </dl>
          <p className={styles.notice}>Bu nümunə yalnız yerli sınaq üçündür. Əlaqə və ödəniş mümkün deyil.</p>
        </div>
      </article>
    </div>
  );
}
