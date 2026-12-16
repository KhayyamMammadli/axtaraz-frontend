"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Ownership } from "./api";
import type { useCardAccess } from "./use-card-access";
import { initialRevision, previewRevision, revisionChanges, revisionIssue, type Revision } from "./profile-revision";
import { loadRevision, sendRevision } from "./profile-revision-api";

const pendingKey = "axtar:demo:aveo-academy:review-v1";
type Session = { base: Revision; draft: Revision; social: boolean; actor: string };
type Stage = "view" | "edit" | "submitted";
type Dialog = "discard" | "submit" | "receipt" | "reset";

function top() {
  window.scrollTo({ top: 0, behavior: "instant" });
}

export function useProfileEditor(source: Ownership, access: ReturnType<typeof useCardAccess>) {
  const router = useRouter();
  const demo = access.demo;
  const back = demo ? "/ownerships/aveo-academy?preview=owner" : "/ownerships/" + source.id;
  const [reload, setReload] = useState(0);
  const actor = demo ? "demo" : access.allowed ? source.id + "/" + access.ownerId : "";
  const [session, setSession] = useState<Session>();
  const [stage, setStage] = useState<Stage>("view");
  const [dialog, setDialog] = useState<Dialog>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const request = useRef(0);
  const state = actor && session?.actor === actor ? session : undefined;
  const editing = !!state && stage === "edit";
  const submitted = !!state && stage === "submitted";
  const changes = state ? revisionChanges(state.base, state.draft) : [];

  useEffect(() => {
    request.current++;
    setSession(undefined);
    setStage("view");
    setBusy(false);
    lock.current = false;
    setDialog(undefined);
    setError("");
    if (!actor) return;
    if (!demo) {
      const id = request.current;
      setBusy(true);
      void loadRevision(source).then(data => {
        if (request.current !== id) return;
        setSession({ ...data, draft: data.base, actor });
        setStage("edit");
      }).catch(reason => {
        if (request.current === id) setError(reason instanceof Error ? reason.message : "Biznes yüklənmədi.");
      }).finally(() => { if (request.current === id) setBusy(false); });
      return () => { request.current++; };
    }
    const base = initialRevision(source);
    setSession({ base, draft: base, social: true, actor });
    setStage("edit");
    try {
      const raw = sessionStorage.getItem(pendingKey);
      if (!raw) return;
      const draft: Revision = JSON.parse(raw);
      if (revisionIssue(draft, base, true) || !revisionChanges(base, draft).length) return;
      setSession({ base, draft, social: true, actor });
      setStage("submitted");
    } catch { /* A missing or unreadable test receipt never changes the public page. */ }
  }, [actor, demo, source, reload]);

  useEffect(() => {
    if (!editing || !changes.length) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [editing, changes.length]);

  async function run(task: () => Promise<() => void>) {
    if (!actor || lock.current) return;
    const id = ++request.current;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const finish = await task();
      if (id === request.current) finish();
    } catch (reason) {
      if (id === request.current) setError(reason instanceof Error && !(reason instanceof DOMException)
        ? reason.message : "Əməliyyat tamamlanmadı. Məlumatları yoxlayıb yenidən cəhd edin.");
    } finally {
      if (id === request.current) { lock.current = false; setBusy(false); }
    }
  }

  function patch(fields: Partial<Revision>) {
    if (!editing || lock.current) return;
    setError("");
    setSession(current => current && ({ ...current, draft: { ...current.draft, ...fields } }));
  }

  function check() {
    if (!state) return false;
    const issue = revisionIssue(state.draft, state.base, demo);
    if (!issue) return true;
    setError(issue[1]);
    const field = document.getElementById("revision-" + issue[0]);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center", behavior: "instant" });
    return false;
  }

  function leave() {
    setDialog(undefined);
    router.replace(back);
  }

  function confirm() {
    if (!state || lock.current) return;
    if (dialog === "reset" && demo) {
      try { sessionStorage.removeItem(pendingKey); setReload(n => n + 1); }
      catch { setError("Sınaq məlumatları silinmədi."); }
    } else if (dialog === "discard") leave();
    else if (dialog === "submit" && !submitted && check()) {
      void run(async () => {
        if (demo) sessionStorage.setItem(pendingKey, JSON.stringify(state.draft));
        else await sendRevision(source, state.base, state.draft);
        return () => { setDialog(undefined); setStage("submitted"); top(); };
      });
    }
  }

  return {
    state, demo, editing, submitted, busy, error, dialog, changes,
    business: state ? previewRevision(source, state.draft) : source,
    patch, confirm, setError,
    retry: () => setReload(n => n + 1),
    receipt: () => setDialog("receipt"),
    review: () => { if (changes.length && check()) setDialog("submit"); },
    cancel: () => editing && changes.length ? setDialog("discard") : leave(),
    reset: () => setDialog("reset"),
    closeDialog: () => { if (!busy) { setDialog(undefined); setError(""); } },
  };
}
export type ProfileEditor = ReturnType<typeof useProfileEditor>;
