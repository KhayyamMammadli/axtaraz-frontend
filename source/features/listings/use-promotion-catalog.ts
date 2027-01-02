import { useEffect, useState } from "react";
import { loadAnnouncementServices, type AnnouncementService } from "../payments/api";
export { serviceOption } from "./promotion-tariffs";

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
