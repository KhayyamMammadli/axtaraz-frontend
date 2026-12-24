import { membershipListings, membershipDetails } from "../../ownerships/birlik/membership-listings";
import { getOwnershipById } from "@/features/ownerships/public-ownership";
import { birlikId, isBirlik, publicBusinessLocation } from "@/features/ownerships/business-contact";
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
  const plan = membershipListings.find(item => item.slug === slug);
  if (plan) return { title: plan.title, robots: { index: false } };
  // Leave transient failures to the page boundary and its retry action.
  try {
    const detail = await getProductBySlug(slug);
    if (detail?.access !== "public") return { title: "Elan tapılmadı", robots: { index: false } };
    return { title: detail.listing.title };
  } catch {
    return { title: "Elan", robots: { index: false } };
  }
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
  const plan = membershipListings.find(item => item.slug === slug);
  if (plan) {
    const business = await getOwnershipById(String(birlikId));
    if (!business || !isBirlik(business) || business.status !== "active") notFound();
    const listing = membershipDetails(plan, publicBusinessLocation(business));
    return <ProductDetail key={listing.id} listing={listing}
      related={membershipListings.filter(item => item.id !== plan.id)} profileContactId={business.id}/>;
  }
  const token = jar.get(sessionCookie)?.value;
  let detail = await getProductBySlug(slug);
  if (detail?.access === "removed") notFound();
  if ((!detail || detail.access === "owner") && token) detail = await getProductBySlug(slug, token);
  if (!detail || detail.access === "removed" || (detail.access === "owner" && !token)) notFound();

  const { listing, related, active } = detail;
  const ownerCustomerId = token ? await ownerForListing(listing.id, token) : undefined;
  if (detail.access === "owner" && !ownerCustomerId) notFound();
  const canPromote = ownerCustomerId !== undefined && active && !listing.inactive;
  return (
    <>
      {detail.access === "public" && !listing.inactive && <FeedViewTracker productId={Number(listing.id)} categoryId={listing.categoryId} />}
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
