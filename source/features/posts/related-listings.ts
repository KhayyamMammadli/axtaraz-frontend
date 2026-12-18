import type { ListingProduct } from "@/features/listings/api";
import { relatedProducts, type BlogPost } from "./api";

type ListingRow = Pick<ListingProduct, "id" | "id_slug" | "title" | "status" | "ownership_id" | "ownership">;
type Reference = NonNullable<BlogPost["related_products"]>[number];

export function matchesOwner(owner: number, item: Reference, requireProof: boolean) {
  const ids = [item.ownership_id, item.ownership?.id].filter(value => value != null);
  if (!ids.length) return !requireProof;
  return ids.every(id => id === owner || id === String(owner));
}

/** Refresh only explicit relationships. A complete empty inventory and unavailable data differ. */
export function resolvePostLinks(posts: BlogPost[], inventory: ListingRow[] | null) {
  const current = inventory && new Map(inventory.map(item => [item.id, item]));
  return posts.map(post => {
    if (!Array.isArray(post.related_products) || !post.related_products.length || post.related_products_count === 0) return post;
    const owner = post.ownership_id;
    const links = post.related_products.flatMap(item => {
      if (!item || (item.status && item.status !== "active")) return [];
      const row = current ? current.get(item.id) : item;
      if (!row || (row.status && row.status !== "active")) return [];
      if (owner != null && (!Number.isSafeInteger(owner) || owner <= 0 ||
        !matchesOwner(owner, item, false) || !matchesOwner(owner, row, true))) return [];
      if (!current) return [item];
      return [{ id: row.id, id_slug: row.id_slug, title: row.title, status: row.status, ownership_id: row.ownership_id ?? row.ownership?.id }];
    });
    const related = relatedProducts({ ...post, related_products: links });
    return { ...post, related_products: related, related_products_count: related.length };
  });
}
