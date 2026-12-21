import { notFound, permanentRedirect, redirect } from "next/navigation";
import { getOwnershipById } from "@/features/ownerships/api";
import { BusinessPage, searchString, type BusinessSearch } from "@/features/ownerships/business-page";

// Old address of a business (cards, notifications, favorites, QR codes): it is never shown, it sends the visitor to
// the business's own address: {subdomain}.axtar.az when the package gives it, otherwise /own/{slug}.
export default async function OldBusinessAddress({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const business = await getOwnershipById(id);
  if (!business) notFound();
  // An api that does not send slugs yet: the business still opens here
  if (!business.slug) return <BusinessPage business={business} search={search as BusinessSearch}/>;
  const query = searchString(search);
  // The storefront depends on the package (it can end): a temporary redirect. The slug never changes.
  if (business.url && /^https?:\/\//.test(business.url)) redirect(business.url.replace(/\/$/, "") + "/" + query);
  permanentRedirect("/own/" + encodeURIComponent(business.slug) + query);
}
