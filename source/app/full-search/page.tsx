import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SearchResults, type SearchParamsObject } from "@/features/search/search-page";
import { catalogNodes } from "@/features/categories/catalog";
import { categoryHref } from "@/features/categories/category-url";

type SearchParams = Promise<SearchParamsObject>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const term = params.title?.trim();
  if (params.photo) return { title: "Şəkillə axtarış", robots: { index: false, follow: false } };
  return {
    title: term ? `${term} elanları` : "Elanlar",
    description: term ? `${term} üzrə elanlar Axtar.az-da` : "Axtar.az elanları",
    alternates: { canonical: "/full-search" },
    robots: { index: !term, follow: true },
  };
}

/** A category without typed words / photo lives at /category/{slug}: ?category={id} (old links, the filter bar) goes there */
async function categoryRedirect(params: SearchParamsObject): Promise<string | null> {
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  if (!category || !/^\d+$/.test(category) || params.title?.trim() || params.photo) return null;
  try {
    const node = (await catalogNodes()).find(item => item.id === Number(category));
    if (!node?.slug) return null;
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key === "category" || value === undefined) continue;
      [value].flat().forEach(item => query.append(key, item));
    }
    const href = categoryHref(node);
    const tail = query.toString();
    return tail ? `${href}?${tail}` : href;
  } catch {
    return null;
  }
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const target = await categoryRedirect(params);
  if (target) redirect(target);
  return <SearchResults params={params}/>;
}
