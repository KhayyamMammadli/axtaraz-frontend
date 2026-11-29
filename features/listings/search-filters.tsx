"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { SearchFilterBar, listingFilterConfig } from "@/features/filters/search-filters";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";

export function ListingFilterBar({ resultCount = 0 }: { resultCount?: number }) {
  const categories = useBusinessOptions("categories");
  const fields = listingFilterConfig.fields.map(field => field.key === "category"
    ? { ...field, expandable: false, options: ["Hamısı", ...categories.options.map(option => option.label)], status: categories.loading ? "Kateqoriyalar yüklənir…" : categories.error, retry: categories.error ? categories.retry : undefined }
    : field);
  const config = {
    ...listingFilterConfig,
    fields,
    drawerFields: fields,
  };
  return <>
    <SearchFilterBar resultCount={resultCount} config={config}/>
    {categories.loading && <LoadingSpinner label="Kateqoriyalar yüklənir"/>}
    {categories.error && <p role="alert" style={{fontSize:13,color:"#ed344f"}}>{categories.error} <button type="button" onClick={categories.retry}>Yenidən cəhd et</button></p>}
  </>;
}
