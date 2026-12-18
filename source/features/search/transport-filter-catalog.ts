import { getListingFieldOptions } from "@/features/listings/edit-api";
import { getTransportFilterFields, type TransportOptionCatalog } from "./transport-filter-fields";

export async function getTransportOptionCatalog(categoryId?: string, signal?: AbortSignal): Promise<TransportOptionCatalog> {
  if (!categoryId || !getTransportFilterFields(categoryId).some(field => typeof field.id === "number" && field.options)) return {};
  const fields = await getListingFieldOptions(categoryId, { revalidate: 900, signal }).catch(() => []);
  return Object.fromEntries(fields.filter(field => field.options.length).map(field => [field.id,
    Object.fromEntries(field.options.filter(option => !option.disabled).map(option => [option.index, option.value])),
  ]));
}
