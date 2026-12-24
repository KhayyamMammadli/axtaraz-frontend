"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useSession } from "../auth/session";
import type { FormState, Picture } from "./business-form";
import { draftScope, loadTrial, saveTrial, trialScope } from "./business-form-store";
import type { PackageQuote } from "./package-match";
import { restoreTrial, sameTrial, trialDraft, type Trial, type TrialDraft } from "./package-trial-data";

type Status = "loading" | "empty" | "saving" | "saved" | "error";
type State = {
  trial: Trial | null;
  choice?: TrialDraft["choice"];
  returnChoice?: RefObject<TrialDraft["choice"]>;
  status: Status;
  update: (value: Trial, plan: PackageQuote) => void;
};
export const TrialContext = createContext<State>({ trial: null, status: "empty", update: () => {} });
export const useTrial = () => useContext(TrialContext);

export function TrialProvider({ children, draftId }: { children: ReactNode; draftId?: string }) {
  const { customer, loading } = useSession();
  const account = trialScope(customer?.id);
  const scope = draftId ? draftScope(account, draftId) : account;
  return <ScopedTrial key={scope} scope={scope} loading={loading}>{children}</ScopedTrial>;
}

function ScopedTrial({ scope, loading, children }: { scope: string; loading: boolean; children: ReactNode }) {
  const [draft, setDraft] = useState<TrialDraft | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  // The browser Back entry can still contain the package from before editing.
  const returnChoice = useRef<TrialDraft["choice"]>(undefined);
  const latest = useRef<TrialDraft | null>(null);
  useEffect(() => {
    if (loading) return;
    let active = true;
    loadTrial(scope).then(value => {
      if (!active) return;
      const restored = restoreTrial(value);
      latest.current = restored;
      setDraft(restored);
      setStatus(restored ? "saved" : "empty");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [loading, scope]);

  const update = useCallback((value: Trial, plan: PackageQuote) => {
    const next = trialDraft(value, plan);
    if (sameTrial(next, latest.current)) return;
    latest.current = next;
    setDraft(next);
    setStatus("saving");
    // IndexedDB serializes writes to the store. Only report the latest edit.
    saveTrial(scope, next).then(() => {
      if (latest.current === next) setStatus(next ? "saved" : "empty");
    }).catch(() => { if (latest.current === next) setStatus("error"); });
  }, [scope]);

  return <TrialContext.Provider value={{ trial: draft?.trial ?? null, choice: draft?.choice, returnChoice, status, update }}>
    {children}
  </TrialContext.Provider>;
}

export function withTrial(form: FormState, trial: Trial | null): FormState {
  if (!trial) return form;
  const { name, slogan, about, logo, cover } = trial;
  const picture = (file?: File): Picture[] => file ? [{ id: file.name, file, url: "", name: file.name }] : [];
  return {
    ...form,
    data: { ...form.data, ...trial.fields?.data, name, slogan, about },
    blocks: trial.fields?.blocks ?? form.blocks,
    schedule: trial.fields?.schedule ?? form.schedule,
    coordinates: trial.fields?.coordinates ?? form.coordinates,
    pictures: {
      logo: picture(logo), cover: picture(cover),
      gallery: (trial.gallery ?? []).map((file, i) => ({ id: i + "-" + file.name, file, url: "", name: file.name })),
    },
  };
}
