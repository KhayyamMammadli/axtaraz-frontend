import { readExampleSelection, type ExampleParams } from "@/features/ownerships/business-landing-selection";
import { profilePosts } from "@/features/ownerships/business-showcase";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { AD_TYPE_VALUES } from "@/features/listings/ad-types";
import { getOfferCategories, getOwnershipOffers, type Ownership } from "@/features/ownerships/api";
import { getPosts } from "@/features/posts/api";
import { isBirlik, publicBusinessLocation } from "@/features/ownerships/business-contact";
import type { BusinessFilters } from "@/features/ownerships/business-inventory";
import { Memberships } from "@/app/ownerships/birlik/memberships";
import { isAcademy } from "@/features/ownerships/business-cards";
import { academyCover } from "@/app/ownerships/aveo-academy/cover";
import { birlikCover } from "@/app/ownerships/birlik/cover";
import { BusinessProfile } from "@/features/ownerships/business-profile";

export type BusinessSearch = ExampleParams & { q?: string; page?: string; category_id?: string; ad_type?: string; preview?: string };

/** Query string of the profile kept when the old address redirects to the new one */
export function searchString(search: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === "string") params.set(key, value);
    else value?.forEach(item => params.append(key, item));
  }
  return params.size ? "?" + params : "";
}

/** The business profile: /own/{slug} and {subdomain}.axtar.az render the same page */
export async function BusinessPage({ business: record, search }: { business: Ownership; search: BusinessSearch }) {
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
  async function loadOffers() {
    const filters: BusinessFilters = { page, query, adType };
    if (categoryId) {
      const categories = await categoriesRequest;
      filters.categoryIds = categories.find(category => category.id === categoryId)?.productCategoryIds ?? [categoryId];
    }
    if (!showOffers) return null;
    return getOwnershipOffers(business.id, filters, business.showcase_product_ids).catch(() => null);
  }
  const [offers, categories, posts] = await Promise.all([
    loadOffers(),
    categoriesRequest,
    business.active_menu_links?.includes("blog") !== false
      ? getPosts().catch(() => []) : [],
  ]);
  const available = offers?.availableCategoryIds;
  const menuCategories = categories
    .filter(category => !available || category.id === categoryId || category.productCategoryIds.some(id => available.has(id)))
    .map(({ id, title, productCategoryIds }) => ({
      id, title, count: offers ? productCategoryIds.reduce((sum, key) => sum + (offers.categoryCounts.get(key) ?? 0), 0) : undefined,
    }));
  const preview = localSamplesEnabled() && search.preview === "biznes";
  return <BusinessProfile customCover={birlik ? birlikCover : academy ? academyCover : undefined}
    homeContent={birlik && !query && !categoryId && !adType && page === 1 ? <Memberships/> : undefined}
    example={readExampleSelection(search)} key={business.id} business={business} preview={preview} posts={profilePosts(posts, business.id, offers?.contacts ?? [])} offers={offers} query={query} page={offers?.page ?? page} categories={menuCategories} categoryId={categoryId} adType={adType}/>;
}
