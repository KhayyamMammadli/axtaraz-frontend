"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { accountJson, accountSignal, subscribeToAccountChange } from "@/features/auth/account-scope";

const traceFailed = "Yükləmə sessiyası yaradılmadı.";

export async function startTrace(account: AbortSignal = accountSignal()): Promise<string> {
  const { response, payload } = await accountJson("/api/uploads/traces", { method: "POST" }, account);
  if (!response.ok) throw new Error(payload?.message || traceFailed);
  const id = payload?.data?.trace_id;
  if (typeof id !== "string" || !id) throw new Error(traceFailed);
  return id;
}

type Trace = { account: AbortSignal; traceId: string; error: string };

export function useUploadTrace(enabled = true) {
  const account = useSyncExternalStore(subscribeToAccountChange, accountSignal, accountSignal);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef<{ account: AbortSignal; request: Promise<string> } | null>(null);

  useEffect(() => {
    if (!enabled || account.aborted) return;
    let active = true;
    // Reuse the request on a Strict Mode remount, never across account changes.
    if (pending.current?.account !== account) {
      pending.current = { account, request: startTrace(account) };
    }
    const { request } = pending.current;
    void request.then(traceId => {
      if (active && !account.aborted) setTrace({ account, traceId, error: "" });
    }).catch(error => {
      if (pending.current?.request === request) pending.current = null;
      if (active && !account.aborted) {
        setTrace({ account, traceId: "", error: error instanceof Error ? error.message : traceFailed });
      }
    });
    return () => { active = false; };
  }, [account, attempt, enabled]);

  const current = enabled && trace?.account === account ? trace : null;
  return {
    traceId: current?.traceId ?? "",
    error: current?.error ?? "",
    retry: () => { setTrace(null); setAttempt(value => value + 1); },
  };
}
