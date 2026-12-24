import { useEffect, useRef, useState } from "react";
import { SELLER_TYPES } from "@/features/search/seller-types";
import type { FilterValues } from "./filter-selection";
import type { FilterRanges } from "./filter-panel";

export type GetPreviewCount = (values: FilterValues, ranges: FilterRanges, signal: AbortSignal) => Promise<number>;

type Snapshot = { values: FilterValues; ranges: FilterRanges };

function schedulePreview(delay: number, run: (signal: AbortSignal) => Promise<void>) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => { void run(controller.signal); }, delay);
  return () => {
    window.clearTimeout(timer);
    controller.abort();
  };
}

// An estimate is optional. Failed or stale requests must not block applying the filters.
export async function previewEstimate(
  fetchCount: GetPreviewCount | undefined, values: FilterValues, ranges: FilterRanges, signal: AbortSignal,
) {
  if (!fetchCount || signal.aborted) return;
  try {
    const count = await fetchCount(values, ranges, signal);
    if (!signal.aborted && Number.isFinite(count) && count >= 0) return count;
  } catch { return undefined; }
}

export function useFilterCounts(getPreviewCount: GetPreviewCount | undefined, drawer: string | null,
  drawerValues: FilterValues, drawerRanges: FilterRanges, showSeller: boolean, hasRangeError: boolean,
) {
  const [preview, setPreview] = useState<Snapshot & { count: number } | null>(null);
  const [sellerCounts, setSellerCounts] = useState<Snapshot & { counts: Record<string, number> }>();
  const previewFetcherRef = useRef(getPreviewCount);
  const hasPreview = Boolean(getPreviewCount);
  useEffect(() => { previewFetcherRef.current = getPreviewCount; }, [getPreviewCount]);

  useEffect(() => {
    if (!showSeller || !hasPreview || hasRangeError) return;
    return schedulePreview(450, async signal => {
      const counts: Record<string, number> = {};
      await Promise.all(Object.keys(SELLER_TYPES).map(async seller => {
        const values = { ...drawerValues, seller: [seller] };
        const count = await previewEstimate(previewFetcherRef.current, values, drawerRanges, signal);
        if (count !== undefined) counts[seller] = count;
      }));
      if (!signal.aborted) setSellerCounts({ values: drawerValues, ranges: drawerRanges, counts });
    });
  }, [showSeller, drawerValues, drawerRanges, hasPreview, hasRangeError]);

  useEffect(() => {
    if (!drawer || !hasPreview || hasRangeError) return;
    return schedulePreview(300, async signal => {
      const count = await previewEstimate(previewFetcherRef.current, drawerValues, drawerRanges, signal);
      if (!signal.aborted && count !== undefined) setPreview({ values: drawerValues, ranges: drawerRanges, count });
    });
  }, [drawer, drawerRanges, drawerValues, hasPreview, hasRangeError]);

  const current = (snapshot: Snapshot) => snapshot.values === drawerValues && snapshot.ranges === drawerRanges;
  return {
    previewCount: preview && current(preview) ? preview.count : undefined,
    hasPreview,
    resetPreview: () => setPreview(null),
    sellerCounts: sellerCounts && current(sellerCounts) ? sellerCounts.counts : undefined,
  };
}
