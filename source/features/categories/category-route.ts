/**
 * /category/{slug} renders the page of /full-search with the id of its category as `category`. The params object it
 * builds is marked here, so that page does not send it back to /category/{slug} again.
 */
const resolved = new WeakSet<object>();

export function categoryRouteParams<T extends object>(params: T): T {
  resolved.add(params);
  return params;
}

export const isCategoryRoute = (params: object) => resolved.has(params);

/** Query of a listing page read in the browser: on /category/{slug} the category is in the path, not in the query */
export function withRouteCategory(params: { toString(): string }, pathname: string, categoryId?: string | number | null) {
  const query = new URLSearchParams(params.toString());
  if (pathname.startsWith("/category/") && categoryId && !query.has("category")) {
    query.set("category", String(categoryId));
    query.sort();
  }
  return query;
}
