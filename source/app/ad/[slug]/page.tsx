import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionCustomer, sessionCookie } from "@/features/auth/server-session";
import { getProductBySlug } from "@/features/listings/api";
import { getEditableListing } from "@/features/listings/edit-api";
import { FeedViewTracker } from "@/features/home/feed-view-tracker";
import { ProductDetail } from "@/features/listings/product-detail";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ promote?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = (await getProductBySlug(slug))?.listing;
  return { title: item?.title || "Elan tapılmadı" };
}
// The seller can be a business. Its public ID is not the signed-in customer's ID.
// Confirm access through the same private endpoint as the listing editor.
async function ownerForListing(id: string, token: string) {
  try {
    const [editable, customer] = await Promise.all([getEditableListing(id, token), getSessionCustomer()]);
    if (editable && customer) return customer.id;
  } catch {
    // A failed permission check must never hide a public listing or grant controls.
  }
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, query, jar] = await Promise.all([params, searchParams, cookies()]);
  const token = jar.get(sessionCookie)?.value;
  let detail = await getProductBySlug(slug);
  if (!detail && token) detail = await getProductBySlug(slug, token);
  if (!detail) notFound();

  const { listing, related, active } = detail;
  const ownerCustomerId = token ? await ownerForListing(listing.id, token) : undefined;
  const canPromote = ownerCustomerId !== undefined && active && !listing.inactive;
  return (
    <>
      {!listing.inactive && <FeedViewTracker productId={Number(listing.id)} />}
      <ProductDetail
        key={listing.id}
        listing={listing}
        related={listing.inactive ? [] : related.slice(0, 20)}
        ownerCustomerId={ownerCustomerId}
        promotionAvailable={canPromote}
        resumePromotion={canPromote && query.promote === "1"}
      />
    </>
  );
}
