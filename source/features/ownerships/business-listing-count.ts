import { plans } from "@/app/ownerships/birlik/plans";
import type { Ownership } from "./api";
import { isBirlik } from "./business-contact";
import type { LocalProfile } from "./profile-card-data";

type CardBusiness = Pick<Ownership, "id" | "subdomain" | "products_count" | "active_menu_links">;

export function businessListingCount(business: CardBusiness, preview?: LocalProfile) {
  const published = business.products_count ?? 0;
  if (preview === "birlik") return plans.length;
  if (!isBirlik(business)) return published;

  // Each plan contributes one local listing, outside the API's product count.
  const showProducts = business.active_menu_links?.includes("products") !== false;
  return plans.length + (showProducts ? published : 0);
}
