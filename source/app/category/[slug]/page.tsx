import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SearchPage, { generateMetadata as searchMetadata } from "@/app/full-search/page";
import { categoryRouteParams } from "@/features/categories/category-route";
import { findCategoryBySlug } from "@/features/listings/catalog-api";

type Query = { [filter: string]: string | string[] | undefined };
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };

export const dynamic = "force-dynamic";

/** The query of the page with the id of the category of the slug, null when there is no such category */
async function categoryQuery({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await findCategoryBySlug(decodeURIComponent(slug));
  if (!category?.slug) return null;
  // title / photo belong to /full-search: a category page is only the ads of the category and its filters
  const { title, photo, match, ...filters } = query;
  void title; void photo; void match;
  return { slug: category.slug, query: categoryRouteParams({ ...filters, category: String(category.id) }) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await categoryQuery(props).catch(() => null);
  if (!found) return { title: "Elanlar" };
  const metadata = await searchMetadata({ searchParams: Promise.resolve(found.query) });
  return { ...metadata, alternates: { canonical: `/category/${encodeURIComponent(found.slug)}` } };
}

/** /category/{slug}: the ads of the category (and its subcategories), same page and filters as /full-search */
export default async function CategoryPage(props: Props) {
  const found = await categoryQuery(props);
  if (!found) notFound();
  return <SearchPage searchParams={Promise.resolve(found.query)}/>;
}
