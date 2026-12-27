import type { ListingDirectory } from "@/components/search-directory";
import { parseAdType } from "@/features/listings/ad-types";
import type { Listing } from "@/features/listings/data";
import { searchWords } from "./search-relevance";

export type CategoryPreview = Pick<ListingDirectory, "listings" | "complete"> & { scope: string };

// A suggestion must never leak from a previous region or filter selection.
export function previewScope(params: URLSearchParams) {
  const copy = new URLSearchParams(params);
  copy.delete("title");
  copy.delete("sort");
  copy.sort();
  return copy.toString();
}

export function categoryPreview(category: number, items: Listing[], params: URLSearchParams, count: number): CategoryPreview {
  return {
    scope: previewScope(params),
    complete: !params.get("title")?.trim() && items.length === count,
    listings: items.map(item => [
      item.id, item.title, item.slug, Number(item.categoryId) || category, String(item.priceAmount ?? ""),
      [...new Set(searchWords([item.business?.name, item.category, item.description].join(" ")))].slice(0, 64).join(" "),
      item.image, parseAdType(item.adType), item.mobileNumber, item.location, item.business?.name,
    ]),
  };
}
