import type { Listing } from "./data";
import { plateMatches, type PlateSearchFilter } from "./registration-plates";

export type DemoPlateFilters = PlateSearchFilter & { minimum: string; maximum: string };

export function matchesDemoPlate(item: Listing, filters: DemoPlateFilters) {
  const price = item.priceAmount;
  return Boolean(item.registrationPlate && plateMatches(item.registrationPlate, filters)
    && price !== undefined && (!filters.minimum || price >= Number(filters.minimum))
    && (!filters.maximum || price <= Number(filters.maximum)));
}
