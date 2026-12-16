import type { MetadataRoute } from "next";
import { getOwnerships } from "@/features/ownerships/api";
import { publicDirectory } from "@/features/public-directory";
import type { BlogPost } from "@/features/posts/api";
import type { ListingProduct } from "@/features/listings/api";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://axtar.az";
  const [products, posts, businesses] = await Promise.all([
    publicDirectory<ListingProduct>("products"), publicDirectory<BlogPost>("posts"), getOwnerships(),
  ]);
  const routes = new Set(["", "/full-search", "/ownerships", "/posts"]);
  for (const { id_slug } of products) if (id_slug) routes.add("/ad/" + encodeURIComponent(id_slug));
  for (const { slug } of posts) if (slug) routes.add("/post/" + encodeURIComponent(slug));
  for (const { id, status } of businesses) if (status === "active") routes.add("/ownerships/" + id);
  return Array.from(routes, path => ({ url: base + path }));
}
