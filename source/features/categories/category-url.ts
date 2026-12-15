/**
 * A category opens at /category/{slug} (the slug of the panel, unique). Without a slug (an old cached answer) the
 * search page with ?category={id} is used; /full-search?category={id} itself redirects to the slug page.
 */
export function categoryHref(category: { id: number | string; slug?: string | null }, extra?: Record<string, string>): string {
  const query = extra ? new URLSearchParams(extra).toString() : "";
  if (category.slug) return `/category/${encodeURIComponent(category.slug)}${query ? `?${query}` : ""}`;
  const params = new URLSearchParams({ category: String(category.id), ...extra });
  return `/full-search?${params}`;
}
