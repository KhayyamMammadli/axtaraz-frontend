"use client";

import { useRouter } from "next/navigation";
import { SearchFilterBar } from "@/features/filters/search-filters";
import { businessDirectoryHref, matchesBusinessFilters, type businessDirectory } from "./filter-config";

type Props = Omit<ReturnType<typeof businessDirectory>, "results" | "page" | "lastPage" | "pageItems"> & { count: number };

export function BusinessDirectoryFilters({ title, selected, config, count, facets }: Props) {
  const router = useRouter();
  return <SearchFilterBar
    key={businessDirectoryHref(title, selected)}
    config={config}
    initialValues={selected}
    resultCount={count}
    getPreviewCount={async values => facets.filter(row => matchesBusinessFilters(row, values)).length}
    onApply={values => router.push(businessDirectoryHref(title, values), { scroll: false })}
  />;
}
