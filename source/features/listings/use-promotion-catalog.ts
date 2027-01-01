import { useEffect, useState } from "react";
import { loadAnnouncementServices, type AnnouncementService } from "../payments/api";
import { isPromotion, isPromotionDays, type Promotion, type PromotionDays } from "./promotion-tariffs";

export function serviceOption(rows: AnnouncementService[], type: Promotion, days: PromotionDays) {
  const matches = rows.flatMap(row => row?.type === type && Array.isArray(row.options)
    ? row.options.filter(item => item?.days === days) : []);
  const item = matches[0];
  if (matches.length !== 1 || !isPromotion(type) || !isPromotionDays(days) ||
    !Number.isSafeInteger(item.id) || item.id <= 0 || !Number.isSafeInteger(item.amount) ||
    item.amount <= 0 || !/^\d+(?:\.\d{1,2})?$/.test(item.amount_azn) ||
    Math.round(Number(item.amount_azn) * 100) !== item.amount) return;
  return item;
}

export function usePromotionCatalog() {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{rows: AnnouncementService[]; error?: string}>();
  useEffect(() => {
    const controller = new AbortController();
    loadAnnouncementServices(AbortSignal.any([controller.signal, AbortSignal.timeout(10000)])).then(rows => {
      if (!Array.isArray(rows) || !rows.length) throw new Error();
      if (!controller.signal.aborted) setResult({rows});
    }).catch(() => {
      if (!controller.signal.aborted) setResult({rows: [], error: "Reklam qiymətləri yüklənmədi."});
    });
    return () => controller.abort();
  }, [attempt]);
  return { rows: result?.rows ?? [], error: result?.error, loading: !result,
    reload: () => { setResult(undefined); retry(n => n + 1); } };
}
