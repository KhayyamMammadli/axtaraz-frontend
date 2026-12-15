import { orderRootCategories } from "@/features/listings/catalog-order";
import type { CatalogCategory } from "@/features/listings/catalog-tree";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import { getTransportFilterFields, TRANSPORT_CARS_CATEGORY } from "@/features/search/transport-filter-fields";

export { categoryHref, type CatalogCategory } from "@/features/listings/catalog-tree";

/** Share the in-flight request and loaded tree between the search header and catalog. */
let catalogRequest: Promise<CatalogCategory[]> | null = null;
export function loadCatalog(): Promise<CatalogCategory[]> {
  catalogRequest ??= fetch("/api/catalog").then(async response => {
    const payload = await response.json();
    if (!response.ok || !Array.isArray(payload.data)) throw new Error("Catalog failed");
    return orderRootCategories(payload.data as CatalogCategory[]);
  }).catch(error => { catalogRequest = null; throw error; });
  return catalogRequest;
}

/** The catalog and the listing filters use the same indices from the public ad form. */
let carMakesRequest: Promise<Readonly<Record<string, string>>> | null = null;

export function loadCatalogCarMakes() {
  carMakesRequest ??= requestCatalogCarMakes().catch(error => {
    carMakesRequest = null;
    throw error;
  });
  return carMakesRequest;
}

async function requestCatalogCarMakes() {
  const field = getTransportFilterFields(TRANSPORT_CARS_CATEGORY).find(field => field.kind === "make");
  const response = await fetch(`/api/ad-options/${TRANSPORT_CARS_CATEGORY}`);
  if (!response.ok) throw new Error("Car makes failed");
  const payload: { data?: ListingFieldOption[] } = await response.json();
  const options = payload.data?.find(({ id }) => id === field?.id)?.options;
  const makes = options?.filter(option => !option.disabled && /^\d+$/.test(option.index) && option.value.trim());
  if (!makes?.length) throw new Error("No car makes");
  return { ...field?.options, ...Object.fromEntries(makes.map(option => [option.index, option.value.trim()])) };
}
