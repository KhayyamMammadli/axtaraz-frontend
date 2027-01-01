import type { FrontendListing } from "@/features/search/frontend-inventory";
import { rankListings } from "@/features/search/search-relevance";
import type { Listing } from "./data";

// A separate local seller for each main category and seller type. Negative IDs
// cannot identify public accounts. The profile links only to local inventory.
export function sampleSeller(item: FrontendListing, catalog: FrontendListing[]) {
  const business = item.sellerType === "business";
  const products = catalog.filter(row => row.parentId === item.parentId && row.sellerType === item.sellerType);
  const seller: NonNullable<Listing["seller"]> = {
    id: -(Number(item.parentId) * 2 + Number(business)),
    name: business ? "Sınaq mağazası" : "Sınaq satıcısı",
    href: "/seller/" + item.slug,
    listingCount: products.length,
  };
  return { seller, products, business };
}

export function sampleSellerInventory(slug: string, catalog: FrontendListing[], term: string, page: number) {
  const item = catalog.find(row => row.slug === slug);
  if (!item) return null;
  const { seller, products, business } = sampleSeller(item, catalog);
  const ordered = [item, ...products.filter(row => row.id !== item.id)];
  const matches = term ? rankListings(ordered, term) : ordered;
  const end = page * 8;
  return { seller, products: matches.slice(end - 8, end), origin: slug, hasMore: matches.length > end, incomplete: false, business };
}
