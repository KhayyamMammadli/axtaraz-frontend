"use client";

import { useEffect, useState } from "react";
import { loadBusinessPackages, type BusinessPackage } from "./api";

/** Business packages of the site: prices per period, features (own + inherited from the parents) and the notice */
export function useBusinessPackages() {
  const [plans, setPlans] = useState<BusinessPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    loadBusinessPackages(controller.signal).then(data => { if (!controller.signal.aborted) setPlans(data); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Paketlər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  return { plans, loading, error, retry: () => setAttempt(value => value + 1) };
}
