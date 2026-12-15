import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SearchResults, type SearchParamsObject } from "@/features/search/search-page";
import { catalogNodes } from "@/features/categories/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParamsObject> };

export const dynamic = "force-dynamic";

/** The category of the slug (the panel keeps slugs unique), null when there is none */
async function findCategory(slug: string) {
  const value = decodeURIComponent(slug);
  return (await catalogNodes()).find(item => item.slug === value) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await findCategory(slug).catch(() => null);
  if (!category) return { title: "Elanlar" };
  return {
    title: `${category.title} elanları`,
    description: `${category.title} üzrə elanlar Axtar.az-da`,
    alternates: { canonical: `/category/${category.slug}` },
  };
}

/** /category/{slug}: the ads of the category (and its subcategories), same page and filters as /full-search */
export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await findCategory(slug);
  if (!category) notFound();
  return <SearchResults params={{ ...query, category: String(category.id) }} heading={`${category.title} elanları`}/>;
}
