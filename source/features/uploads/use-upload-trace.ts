"use client";
import { useEffect, useRef, useState } from "react";
export function useUploadTrace(enabled = true) {
  const [traceId, setTraceId] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const pending = useRef<Promise<string> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setError("");
    const request = pending.current ??= fetch("/api/uploads/traces", { method: "POST", cache: "no-store" }).then(async response => {
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Yükləmə sessiyası yaradılmadı.");
      if (typeof payload.data?.trace_id !== "string" || !payload.data.trace_id) throw new Error("Yükləmə sessiyası yaradılmadı.");
      return payload.data.trace_id as string;
    });
    void request.then(id => { if (active) setTraceId(id); }).catch(error => {
      if (pending.current === request) pending.current = null;
      if (active) setError(error instanceof Error ? error.message : "Yükləmə sessiyası yaradılmadı.");
    });
    return ()=>{active=false;};
  }, [attempt, enabled]);
  return { traceId, error, retry: ()=>setAttempt(value=>value+1) };
}
