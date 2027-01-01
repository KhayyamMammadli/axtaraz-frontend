import { withTrialPrice } from "./sample-discount";
import type { Listing } from "@/features/listings/data";
import { getLocalSamples } from "./local-samples";

export type FrontendListing = Listing & {
  categoryId: string;
  parentId: string;
  categoryName: string;
  href: string;
};

// Business offers are real API announcements; only the development samples live here
export async function frontendInventory(categoryId?: string, term = "") {
  return withTrialPrice(getLocalSamples(categoryId, term));
}
