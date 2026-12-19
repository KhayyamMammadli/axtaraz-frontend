import type { Listing } from "@/features/listings/data";
import { getLocalSamples } from "./local-samples";

export type FrontendListing = Listing & {
  categoryId: string;
  parentId: string;
  categoryName: string;
  href: string;
};

// Generated test examples of the local preview (AveoAcademy's programmes are announcements of the API).
export function frontendInventory(categoryId?: string, term = "") {
  return getLocalSamples(categoryId, term);
}
