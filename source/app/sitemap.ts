import type { MetadataRoute } from "next";
import { getOwnerships } from "@/features/ownerships/api";
import { businessPublicHref } from "@/features/ownerships/business-address";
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
  const pages = Array.from(routes, path => base + path);
  // A business is listed at its own address: {subdomain}.axtar.az or /own/{slug}
  for (const business of businesses) if (business.status === "active") {
    const href = businessPublicHref(business);
    pages.push(href.startsWith("/") ? base + href : href);
  }
  return Array.from(new Set(pages), url => ({ url }));
}
