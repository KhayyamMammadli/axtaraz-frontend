import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { sessionCookie } from "@/features/auth/server-session";
import { getProductBySlug } from "@/features/listings/api";
import { FeedViewTracker } from "@/features/home/feed-view-tracker";
import { ProductDetail } from "@/features/listings/product-detail";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ promote?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = (await getProductBySlug(slug))?.listing;
  return { title: item?.title || "Elan tapılmadı" };
}
export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  let detail = await getProductBySlug(slug);
  // Not active ads are visible to their owner only: ask again with the session
  if (!detail) {
    const token = (await cookies()).get(sessionCookie)?.value;
    if (token) detail = await getProductBySlug(slug, token);
  }
  if (!detail) notFound();
  if (detail.listing.inactive) return <ProductDetail listing={detail.listing} related={[]}/>;
  return <><FeedViewTracker productId={Number(detail.listing.id)}/><ProductDetail listing={detail.listing} related={detail.related.slice(0, 20)} resumePromotion={query.promote === "1"}/></>;
}
