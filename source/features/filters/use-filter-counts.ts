import { useEffect, useRef, useState } from "react";
import type { FilterValues } from "./filter-selection";
import type { FilterRanges } from "./filter-panel";

export type GetPreviewCount = (values: FilterValues, ranges: FilterRanges, signal: AbortSignal) => Promise<number>;

export function useFilterCounts(getPreviewCount: GetPreviewCount | undefined, drawer: string | null,
  drawerValues: FilterValues, drawerRanges: FilterRanges, showSeller: boolean, hasRangeError: boolean,
) {
  const [preview, setPreview] = useState<{ values: FilterValues; ranges: FilterRanges; count: number } | null>(null);
  const previewFetcherRef = useRef(getPreviewCount);
  const hasPreview = Boolean(getPreviewCount);
  const previewCount = preview?.values === drawerValues && preview?.ranges === drawerRanges ? preview.count : undefined;
  const [sellerCounts, setSellerCounts] = useState<{ values: FilterValues; ranges: FilterRanges; counts: Record<string, number> }>();
  useEffect(() => {
    if (!showSeller || !hasPreview || hasRangeError) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const fetchCount = previewFetcherRef.current;
      if (!fetchCount) return;
      const counts: Record<string, number> = {};
      await Promise.all(["business", "individual"].map(async value => {
        try {
          const count = await fetchCount({ ...drawerValues, seller: [value] }, drawerRanges, controller.signal);
          if (Number.isFinite(count) && count >= 0) counts[value] = count;
        } catch { /* A failed estimate must not block the filters. */ }
      }));
      if (!controller.signal.aborted) setSellerCounts({ values: drawerValues, ranges: drawerRanges, counts });
    }, 450);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [showSeller, drawerValues, drawerRanges, hasPreview, hasRangeError]);
  useEffect(() => { previewFetcherRef.current = getPreviewCount; }, [getPreviewCount]);
  useEffect(() => {
    if (!drawer || !hasPreview || hasRangeError) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const count = await previewFetcherRef.current?.(drawerValues, drawerRanges, controller.signal);
        if (!controller.signal.aborted && typeof count === "number" && Number.isFinite(count) && count >= 0) {
          setPreview({ values: drawerValues, ranges: drawerRanges, count });
        }
      } catch {
        // Filtering remains available if an optional preview fails.
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [drawer, drawerRanges, drawerValues, hasPreview, hasRangeError]);
  return {
    previewCount, hasPreview, resetPreview: () => setPreview(null),
    sellerCounts: sellerCounts?.values === drawerValues && sellerCounts.ranges === drawerRanges
      ? sellerCounts.counts : undefined,
  };
}
