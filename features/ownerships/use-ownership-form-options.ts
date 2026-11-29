"use client";

import { useEffect, useState } from "react";

type FormOptions = {
  templates: string[];
  menu_links: string[];
  week_days: { id: number; name: string }[];
  categories: { id: number; title: string }[];
};

export function useOwnershipFormOptions() {
  const [data, setData] = useState<FormOptions>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/business-options/ownership-create", { signal: controller.signal }).then(async response => {
      const payload = await response.json();
      if (!response.ok || payload.success !== true) throw new Error(payload.message || "Biznes forması seçimləri yüklənmədi.");
      if (!controller.signal.aborted) setData(payload.data);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message || "Biznes forması seçimləri yüklənmədi.");
    });
    return () => controller.abort();
  }, [attempt]);
  return { data, error, loading: !data && !error, retry: () => { setError(""); setAttempt(value => value + 1); } };
}
