"use client";

import { postDirectoryHref } from "./post-filter-url";
import { useRouter } from "next/navigation";
import { SearchFilterBar, type FilterConfig } from "@/features/filters/search-filters";
import type { FilterValues } from "@/features/filters/filter-selection";
import { matchesPostFilters, type PostFacets } from "./filter-config";

type Props = {
  config: FilterConfig;
  selected: FilterValues;
  title: string;
  facets: PostFacets[];
  count: number;
};

export function PostDirectoryFilters({ config, selected, title, facets, count }: Props) {
  const router = useRouter();
  return <SearchFilterBar
    key={postDirectoryHref(title, selected)}
    config={config}
    initialValues={selected}
    resultCount={count}
    getPreviewCount={async values => facets.filter(row => matchesPostFilters(row, values)).length}
    onApply={values => router.push(postDirectoryHref(title, values), { scroll: false })}
  />;
}
