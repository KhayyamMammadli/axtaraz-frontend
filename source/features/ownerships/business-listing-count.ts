import type { Ownership } from "./api";
import type { LocalProfile } from "./profile-card-data";

type CardBusiness = Pick<Ownership, "id" | "subdomain" | "products_count" | "active_menu_links">;

export function businessListingCount(business: CardBusiness, preview?: LocalProfile) {
  // Birlik's membership packages are API announcements too (2026-12-21), counted in products_count
  void preview;
  return business.products_count ?? 0;
}
