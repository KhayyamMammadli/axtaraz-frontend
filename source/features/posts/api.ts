import { plainArticle } from "@/features/posts/article-images";
import { localSamplesEnabled } from "../search/sample-access";
import { publicDirectory } from "@/features/public-directory";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
export type BlogAuthor = {
  id: number;
  name?: string | null;
  last_name?: string | null;
  logo?: string | null;
  created_at?: string;
};

export type BlogPost = {
  localGuide?: "apartment" | "photo" | "washer" | "course";
  id: number;
  title: string;
  slug: string;
  short_description?: string | null;
  description?: string | null;
  attachment?: string | null;
  attachment_full?: string | null;
  status?: string;
  view_count?: number;
  ownership_id?: number | null;
  created_by?: BlogAuthor | null;
  ownership?: { title?: string; logo?: string | null } | null;
  category?: { title?: string } | string | null;
  subcategory?: { title?: string } | string | null;
  tags?: (string | { title?: string; name?: string })[];
  related_products_count?: number;
  related_products?: {
    id: number; id_slug?: string; title?: string; status?: string;
    ownership_id?: number | string | null;
    ownership?: { id: number | string } | null;
  }[];
  created_at?: string;
  images?: (string | { image?: string; image_full?: string; url?: string })[];
  images_full?: string[];
  gallery?: (string | { image?: string; image_full?: string; url?: string })[];
};

const POSTS_API_URL = `${AXTAR_API_BASE_URL}posts`;

export function getPostAuthor(post: BlogPost): string {
  return post.ownership?.title?.trim() || [post.created_by?.name, post.created_by?.last_name]
    .map(name => name?.trim()).filter(Boolean)
    .join(" ");
}

export function getPostCategory(post: BlogPost): string {
  const sub = typeof post.subcategory === "string" ? post.subcategory : post.subcategory?.title;
  if (sub?.trim()) return sub.trim();
  const name = typeof post.category === "string" ? post.category : post.category?.title;
  return name?.trim() ?? "";
}

export function postTags(post: Pick<BlogPost, "tags">) {
  const tags = new Map<string, string>();
  if (!Array.isArray(post.tags)) return [];
  for (const item of post.tags) {
    const raw = typeof item === "string" ? item : item?.title ?? item?.name;
    if (typeof raw !== "string") continue;
    const tag = raw.trim().replace(/^#+/, "").trim();
    const key = tag.toLocaleLowerCase("az");
    if (tag && !tags.has(key)) tags.set(key, tag);
  }
  return [...tags.values()];
}

export function postInfo(post: BlogPost) {
  const text = plainArticle(post.description).replace(/<[^>]*>|&nbsp;/gi, " ").trim();
  const wordCount = text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  const count = post.related_products_count;
  const related = Array.isArray(post.related_products) ? relatedProducts(post).length
    : typeof count === "number" && Number.isSafeInteger(count) && count > 0 ? count : 0;
  return {
    category: getPostCategory(post),
    author: getPostAuthor(post),
    logo: post.ownership?.title?.trim() ? post.ownership.logo : post.created_by?.logo,
    date: formatPostDate(post.created_at),
    minutes: wordCount ? Math.ceil(wordCount / 200) : 0,
    related,
  };
}

export function postGallery(post: BlogPost) {
  const images = [...(post.images_full ?? []), ...(post.gallery ?? []), ...(post.images ?? [])]
    .map(item => typeof item === "string" ? item : item.image_full || item.url || item.image)
    .filter((src): src is string => Boolean(src && src !== post.attachment && src !== post.attachment_full));
  return [...new Set(images)];
}

export function getPostImage(post: BlogPost): string {
  return post.attachment || post.attachment_full || "";
}

export function formatPostDate(value?: string): string {
  if (!value) return "";
  // API timestamps without an offset represent UTC; never use the browser's timezone.
  const normalized = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
    ? `${value.replace(" ", "T")}Z`
    : value;
  const date = new Date(normalized);
  if (!Number.isFinite(date.getTime())) return "";
  // Explicit formatting avoids differences in server/browser ICU locale data.
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

export async function getPosts(): Promise<BlogPost[]> {
  return publicDirectory<BlogPost>("posts");
}

export async function getReaderPosts(): Promise<BlogPost[]> {
  if (!localSamplesEnabled()) return getPosts();
  const { withLocalGuides } = await import("./local-guides");
  return withLocalGuides(await getPosts().catch(() => []));
}

export function relatedProducts(post: BlogPost) {
  if (post.related_products_count === 0) return [];
  const related = Array.isArray(post.related_products) ? post.related_products : [];
  const active = related.filter(item => Number.isSafeInteger(item?.id) && item.id > 0 && (!item.status || item.status === "active"));
  const linked = active.filter(item => typeof item.id_slug === "string" && /^(?!\.{1,2}$)[^\s\/\\?#%]{1,300}$/.test(item.id_slug));
  const rows = linked.length ? linked : active.filter(item => !item.id_slug);
  const destinations = new Set<string>();
  return [...new Map(rows.map(item => [item.id, item])).values()].filter(item => {
    if (!item.id_slug) return true;
    if (destinations.has(item.id_slug)) return false;
    destinations.add(item.id_slug);
    return true;
  });
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  if (!slug || slug.length > 300 || /[\s/\\?#]/.test(slug)) return null;
  const local = localSamplesEnabled() ? await import("./local-guides") : null;
  const guide = local?.localGuideBySlug(slug);
  if (guide) return guide;
  const response = await fetch(`${POSTS_API_URL}/${encodeURIComponent(slug)}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(12000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Bloq yüklənmədi.");
  const payload = await response.json();
  const post = payload.data?.post;
  if (payload.success === false || !Number.isSafeInteger(post?.id) || typeof post.title !== "string" || post.slug !== slug || (post.status && post.status !== "active")) return null;
  return local?.isDemoFixture(post) ? null : post;
}
