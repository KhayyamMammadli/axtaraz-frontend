import { publicNumber } from "@/features/search/public-number";
import { rankListings } from "@/features/search/search-relevance";
import { parseAdType } from "./ad-types";
import type { ListingProduct } from "./api";
import type { Listing } from "./data";

type PublicDetail = {
  status?: string;
  ownership?: unknown;
  customer?: { id?: number } | null;
};

export function belongsToIndividual(product: PublicDetail, sellerId: number) {
  return Number.isSafeInteger(sellerId) && sellerId > 0 && product.status === "active"
    && product.ownership === null && product.customer?.id === sellerId;
}

// The public feed does not identify individual sellers. Only the detail response
// can establish that relationship. Bound lookups and never use the feed as proof.
const pageSize = 8;

export async function sellerInventory(
  sellerId: number,
  origin: string,
  term: string,
  page: number,
  feed: ListingProduct[] | null,
  verify: (slug: string, sellerId: number) => Promise<Listing | null>,
) {
  const candidates = (feed ?? []).filter(row => !row.ownership && row.ownership_id == null
    && (!row.status || row.status === "active") && row.id_slug !== origin);
  const ranked = rankListings(candidates.map(row => ({
    id: String(row.id), slug: row.id_slug, title: row.title, description: row.description,
    mobileNumber: publicNumber(row), categoryId: row.category_id ?? row.category?.id, category: row.category?.title, adType: parseAdType(row.ad_type),
  })), term);
  const start = (page - 1) * pageSize;
  const batch = ranked.slice(start, start + pageSize);
  const [source, ...checked] = await Promise.all([
    origin ? verify(origin, sellerId) : null,
    ...batch.map(row => verify(row.slug, sellerId).catch(() => undefined)),
  ]);
  if (origin && (source?.slug !== origin || source.seller?.id !== sellerId)) return null;
  const rows = checked.filter((ad, index): ad is Listing => ad?.seller?.id === sellerId
    && ad.id === batch[index].id && ad.slug === batch[index].slug);
  const seller = (source ?? rows[0])?.seller;
  if (!seller || seller.id !== sellerId) return null;

  const products = rankListings(page === 1 && source ? [source, ...rows] : rows, term);
  return {
    seller, products, origin: source?.slug ?? rows[0].slug,
    hasMore: ranked.length > start + pageSize,
    incomplete: !feed || checked.includes(undefined),
  };
}
