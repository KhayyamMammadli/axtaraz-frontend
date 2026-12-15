import { AD_TYPE_VALUES } from "@/features/listings/ad-types";
import { notFound } from "next/navigation";
import { getOfferCategories, getOwnershipById, getOwnershipOffers } from "@/features/ownerships/api";
import { BusinessProfile } from "@/features/ownerships/business-profile";

export default async function BusinessPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; page?: string; category_id?: string; ad_type?: string }>;
}) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const business = await getOwnershipById(id);
  if (!business) notFound();
  const query = typeof search.q === "string" ? search.q.trim().slice(0, 200) : "";
  const pageNumber = Number(search.page);
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
  const adType = AD_TYPE_VALUES.find(type => type === search.ad_type);
  const rawCategory = Number(search.category_id);
  const categoryId = Number.isSafeInteger(rawCategory) && rawCategory > 0 ? rawCategory : undefined;
  const showOffers = business.active_menu_links?.includes("products") !== false;
  const categoriesRequest = showOffers ? getOfferCategories().catch(() => []) : Promise.resolve([]);
  const [offers, categories] = await Promise.all([
    showOffers
      ? (categoryId
        ? categoriesRequest.then(categories => getOwnershipOffers(business.id, {
          page, query, adType, categoryIds: categories.find(category => category.id === categoryId)?.productCategoryIds ?? [categoryId],
        }))
        : getOwnershipOffers(business.id, { page, query, adType })).catch(() => null)
      : null,
    categoriesRequest,
  ]);
  const available = offers?.availableCategoryIds;
  const menuCategories = categories
    .filter(category => !available || category.id === categoryId || category.productCategoryIds.some(id => available.has(id)))
    .map(({ id, title }) => ({ id, title }));
  return <BusinessProfile business={business} offers={offers} query={query} page={offers?.page ?? page} categories={menuCategories} categoryId={categoryId} adType={adType}/>;
}
