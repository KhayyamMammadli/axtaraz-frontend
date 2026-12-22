import { readExampleSelection, type ExampleParams } from "@/features/ownerships/business-landing-selection";
import { profilePosts } from "@/features/ownerships/business-showcase";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { AD_TYPE_VALUES } from "@/features/listings/ad-types";
import { notFound } from "next/navigation";
import { getOfferCategories, getOwnershipById, getOwnershipListingViews, getOwnershipOffers } from "@/features/ownerships/api";
import { getPosts } from "@/features/posts/api";
import { isBirlik, publicBusinessLocation } from "@/features/ownerships/business-contact";
import { localBusinessOffers, type BusinessFilters } from "@/features/ownerships/business-inventory";
import { membershipOffers } from "../birlik/membership-listings";
import { Memberships } from "../birlik/memberships";
import { isAcademy } from "@/features/ownerships/business-cards";
import { academyCover } from "../aveo-academy/cover";
import { birlikCover } from "../birlik/cover";
import { BusinessProfile } from "@/features/ownerships/business-profile";

export default async function BusinessPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<ExampleParams & { q?: string; page?: string; category_id?: string; ad_type?: string; preview?: string }>;
}) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const record = await getOwnershipById(id);
  if (!record) notFound();
  const birlik = isBirlik(record);
  const business = birlik ? publicBusinessLocation(record) : record;
  const academy = isAcademy(business);
  const query = typeof search.q === "string" ? search.q.trim().slice(0, 200) : "";
  const pageNumber = Number(search.page);
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
  const adType = AD_TYPE_VALUES.find(type => type === search.ad_type);
  const rawCategory = Number(search.category_id);
  const categoryId = Number.isSafeInteger(rawCategory) && rawCategory > 0 ? rawCategory : undefined;
  const showOffers = business.active_menu_links?.includes("products") !== false;
  const categoriesRequest = showOffers ? getOfferCategories().catch(() => []) : Promise.resolve([]);
  const localOffers = birlik ? membershipOffers : [];
  async function loadOffers() {
    const filters: BusinessFilters = { page, query, adType };
    if (categoryId) {
      const categories = await categoriesRequest;
      filters.categoryIds = categories.find(category => category.id === categoryId)?.productCategoryIds ?? [categoryId];
    }
    const fallback = () => localOffers.length ? localBusinessOffers(localOffers, filters) : null;
    if (!showOffers) return fallback();
    return getOwnershipOffers(business.id, filters, business.showcase_product_ids, localOffers).catch(fallback);
  }
  const [offers, categories, posts, standaloneViews] = await Promise.all([
    loadOffers(),
    categoriesRequest,
    business.active_menu_links?.includes("blog") !== false
      ? getPosts().catch(() => []) : [],
    showOffers ? null : getOwnershipListingViews(business).catch(() => null),
  ]);
  const available = offers?.availableCategoryIds;
  const menuCategories = categories
    .filter(category => !available || category.id === categoryId || category.productCategoryIds.some(id => available.has(id)))
    .map(({ id, title, productCategoryIds }) => ({
      id, title, count: offers ? productCategoryIds.reduce((sum, key) => sum + (offers.categoryCounts.get(key) ?? 0), 0) : undefined,
    }));
  const preview = localSamplesEnabled() && search.preview === "biznes";
  return <BusinessProfile listingViews={standaloneViews} customCover={birlik ? birlikCover : academy ? academyCover : undefined}
    homeContent={birlik && !query && !categoryId && !adType && page === 1 ? <Memberships/> : undefined}
    example={readExampleSelection(search)} key={business.id} business={business} preview={preview} posts={profilePosts(posts, business.id, offers?.contacts ?? [])} offers={offers} query={query} page={offers?.page ?? page} categories={menuCategories} categoryId={categoryId} adType={adType}/>;
}
