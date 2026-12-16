import type { FilterValues } from "@/features/filters/filter-selection";

export const postFilterKeys = ["postCategory", "author", "sort"] as const;

export function postDirectoryHref(title: string, values: FilterValues) {
  const params = new URLSearchParams();
  if (title) params.set("title", title);
  for (const key of postFilterKeys) {
    values[key]?.forEach(value => params.append(key, value));
  }
  return params.size ? `/posts?${params}` : "/posts";
}
