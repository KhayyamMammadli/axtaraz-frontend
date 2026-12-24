import { getPublicPlaces } from "@/features/listings/places-api";
import { publicNumber } from "./public-number";
import { publicBusinesses, publicPosts } from "./public-entries";
import { listingPriceAmount } from "@/features/listings/listing-facts";
import { parseAdType } from "@/features/listings/ad-types";
import type { ListingDirectory } from "@/components/search-directory";
import { businessEntry, postEntry, previewEntry } from "./universal-search";
import { searchWords } from "./search-relevance";
import { publicInventory } from "./public-search";
import { frontendInventory } from "./frontend-inventory";

function keywords(description?: string, business?: string | null) {
  return [...new Set(searchWords([business, description].join(" ")))].slice(0, 64).join(" ");
}

async function listingDirectory(): Promise<ListingDirectory> {
  const [rows, places] = await Promise.all([
    publicInventory(), getPublicPlaces("cities", 3000).catch(() => []),
  ]);
  const cities = new Map(places.map(place => [place.id, place.title.trim()]));
  const categoryTitles: ListingDirectory["categoryTitles"] = {};
  for (const item of rows ?? []) {
    if (item.category?.id && item.category.title) categoryTitles[item.category.id] = item.category.title;
  }
  const listings: ListingDirectory["listings"] = (rows ?? []).map(item => [
    String(item.id), item.title, item.id_slug, Number(item.category_id ?? item.category?.id), String(listingPriceAmount(item) ?? ""),
    keywords(item.description, item.ownership?.title), item.image || "", parseAdType(item.ad_type), publicNumber(item), cities.get(Number(item.city_id)), item.ownership?.title?.trim() || undefined,
  ]);
  for (const item of await frontendInventory()) {
    categoryTitles[Number(item.categoryId)] ??= item.categoryName;
    listings.push([item.id, item.title, item.slug, Number(item.categoryId), String(item.priceAmount ?? ""), keywords(item.description, item.business?.name), item.image, parseAdType(item.adType), item.mobileNumber, item.location, item.business?.name]);
  }
  return { complete: rows !== null, categoryTitles, listings };
}

export function searchDirectory() {
  return {
    products: listingDirectory(),
    businesses: publicBusinesses().then(rows => rows.map(row => previewEntry(businessEntry(row)))).catch(() => []),
    posts: publicPosts().then(rows => rows.map(row => previewEntry(postEntry(row)))).catch(() => []),
  };
}
