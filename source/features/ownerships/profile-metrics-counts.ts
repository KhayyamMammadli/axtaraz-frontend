export function validCount(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

// Accept decimal strings only at the API boundary, never in local counters.
export function apiCount(value: unknown) {
  return validCount(typeof value === "string" && /^(0|[1-9]\d*)$/.test(value) ? Number(value) : value);
}

type ProductViews = {
  id: number;
  view_count?: number | null;
  ownership_id?: number | string | null;
  ownership?: { id: number } | null;
};

// Use the complete public inventory, before search, pagination, or showcase selection.
// An overlapping page can repeat a product. An incomplete inventory is not a total.
export function sumListingViews(ownerId: number, products: ProductViews[], expected?: number) {
  if (apiCount(expected) === null) return null;
  const counts = new Map<number, number>();
  for (const item of products) {
    if (!Number.isSafeInteger(item.id) || item.id <= 0 ||
        Number(item.ownership_id ?? item.ownership?.id) !== ownerId ||
        (item.ownership && item.ownership.id !== ownerId)) return null;
    const views = apiCount(item.view_count);
    if (views === null) return null;
    counts.set(item.id, Math.max(views, counts.get(item.id) ?? 0));
  }
  if (counts.size !== apiCount(expected)) return null;
  let total = 0;
  for (const views of counts.values()) total += views;
  return validCount(total);
}

export function businessViews(profile: unknown, aggregate: unknown, inventory: unknown) {
  const views = apiCount(profile);
  const listingViews = apiCount(aggregate) ?? apiCount(inventory);
  const totalViews = views === null || listingViews === null ? null : validCount(views + listingViews);
  return { views, listingViews, totalViews };
}

// A missing counter is unknown. Identify the available source in the tooltip.
export function publicViewCount({ views, listingViews, totalViews }: ReturnType<typeof businessViews>) {
  const format = (value: number) => value.toLocaleString("az-AZ");
  if (totalViews !== null && views !== null && listingViews !== null) {
    return {
      text: format(totalViews),
      explanation: `${format(totalViews)} baxış · Profil və elanlar üzrə cəmi`,
    };
  }
  if (views !== null && listingViews !== null) return null;
  const known = views ?? listingViews;
  if (known === null) return null;
  const source = views === null ? "Elanlara" : "Profilə";
  const missing = views === null ? "Profilin" : "Elanların";
  return {
    text: format(known),
    explanation: `${source} ${format(known)} baxış. ${missing} baxış sayı hələ məlum deyil.`,
  };
}
