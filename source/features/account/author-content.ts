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

export const publicationStatuses = [
  { value: "active", label: "Aktiv" },
  { value: "pending", label: "Yoxlanışda" },
  { value: "rework", label: "Dəyişiklik yoxlanılır" },
  { value: "banned", label: "İmtina edilib" },
];

export function publicationLabel(status: string) {
  return publicationStatuses.find(item => item.value === status)?.label ?? "Status məlum deyil";
}

export type OwnerPost = Omit<AuthorPost, "views"> & { views: number | null; created_at?: string };

// GET my/posts returns newest first. Never forward body HTML or author data to the list.
export function ownerPosts(data: unknown): OwnerPost[] {
  if (!Array.isArray(data)) throw new Error("Bloq siyahısı alınmadı.");
  return data.map(item => {
    if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 || typeof item.title !== "string" ||
      !item.title.trim() || typeof item.status !== "string") throw new Error("Bloq məlumatı natamamdır.");
    const count = typeof item.view_count === "string" && /^\d+$/.test(item.view_count)
      ? Number(item.view_count) : item.view_count;
    const image = item.attachment || item.attachment_full;
    return {
      id: item.id, title: item.title.trim(), status: item.status,
      views: Number.isSafeInteger(count) && count >= 0 ? count : null,
      slug: typeof item.slug === "string" ? item.slug : null,
      image: typeof image === "string" ? image : null,
      created_at: typeof item.created_at === "string" ? item.created_at : undefined,
    };
  });
}
