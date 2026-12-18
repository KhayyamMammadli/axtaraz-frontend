import { matchesOwner } from "@/features/posts/related-listings";
import { relatedProducts, type BlogPost } from "@/features/posts/api";
import type { ListingProduct } from "@/features/listings/api";
import { isJobCategory } from "@/features/search/price-range";

type CampaignProduct = ListingProduct & { discount_ends_at?: string | null };

export function hasEnded(item: CampaignProduct, now: number) {
  const end = item.discount_ends_at;
  if (end == null) return false;
  return typeof end !== "string" || !/(?:Z|[+-]\d{2}:\d{2})$/.test(end) || !(Date.parse(end) > now);
}

// Only IDs from the active inventory of this business can appear in its storefront.
export function businessShowcase(products: CampaignProduct[], order?: number[], now = Date.now()) {
  const active = products.filter(item => !item.status || item.status === "active");
  const byId = new Map(active.map(row => [row.id, row]));
  const manual = Array.isArray(order) ? [...new Set(order)].flatMap(id => byId.get(id) ?? []) : [];
  const featured = active.filter(item => item.level === "premium" || item.level === "vip");
  const showcase = (manual.length ? manual : featured.length ? featured : active).slice(0, 4);
  const discounts = active.filter(item => {
    if (hasEnded(item, now)) return false;
    if ((item.ad_type && item.ad_type !== "offer") || isJobCategory(String(item.category_id ?? item.category?.id))) return false;
    const current = Number(item.price);
    const previous = Number(item.price_before);
    return Number.isFinite(previous) && previous > current && current > 0;
  });
  // Promote before pagination so pinned cards never repeat on the following page.
  const pinned = new Set(showcase.map(row => row.id));
  const inventory = [...showcase, ...active.filter(row => !pinned.has(row.id))];
  return { showcase, inventory, discounts, promoted: Boolean(manual.length || featured.length) };
}

// Source links from the confirmed inventory instead of trusting stale slugs in a blog response.
export function profilePosts(posts: BlogPost[], ownerId: number, contacts: {id: number; ownerId: number; slug: string}[]) {
  const slugs = new Map(contacts.filter(item => item.ownerId === ownerId).map(item => [item.id, item.slug]));
  return posts.filter(post => Number(post.ownership_id) === ownerId).map(post => {
    const references = Array.isArray(post.related_products) ? post.related_products : [];
    const links = references
      .filter(row => row && matchesOwner(ownerId, row, false) && slugs.has(row.id))
      .map(row => ({ ...row, id_slug: slugs.get(row.id) }));
    const related = relatedProducts({ ...post, related_products: links });
    return { ...post, related_products: related, related_products_count: related.length };
  });
}
