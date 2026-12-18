import type { AccountStatistics } from "./account-statistics";

export type AuthorPost = Pick<AccountStatistics["posts"]["top"][number], "id" | "title" | "status" | "views"> & { image?: string | null; slug?: string | null };
export type AuthorPosts = { total: number; items: AuthorPost[] };

function validPost(row: unknown): row is AuthorPost {
  if (!row || typeof row !== "object") return false;
  const item = row as Record<string, unknown>;
  return Number.isSafeInteger(item.id) && Number(item.id) > 0
    && typeof item.title === "string" && !!item.title.trim()
    && typeof item.status === "string" && (item.slug == null || typeof item.slug === "string")
    && (item.image == null || typeof item.image === "string")
    && typeof item.views === "number" && Number.isFinite(item.views) && item.views >= 0;
}

// The existing dashboard exposes ranked posts only. Do not infer a complete inventory from it.
export function authorPosts(value: unknown): AuthorPosts {
  if (!value || typeof value !== "object") throw new Error("Bloq məlumatları alınmadı.");
  const { total, top } = value as Record<string, unknown>;
  if (typeof total !== "number" || !Number.isSafeInteger(total) || total < 0 ||
    !Array.isArray(top) || !top.every(validPost)) throw new Error("Bloq məlumatları natamamdır.");
  const items = Array.from(new Map(top.map(item => [item.id, item])).values());
  if (items.length > total) throw new Error("Bloq sayı siyahıya uyğun deyil.");
  return { total, items };
}

export function publicPostLink(post: Pick<AuthorPost, "slug" | "status">) {
  const slug = post.slug?.trim();
  return post.status === "active" && slug && slug !== "." && slug !== ".." ? "/post/" + encodeURIComponent(slug) : null;
}

export function visibleBusinesses<T extends { id: number }>(businesses: readonly T[], hidden: ReadonlySet<number>) {
  return businesses.filter(item => !hidden.has(item.id));
}
