import { useEffect, useMemo, useRef, useState } from "react";
import type { EditableListing, ListingFieldOption } from "./edit-api";
import type { AdType } from "./ad-types";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { saveGuestListing, takeGuestListing, draftStorage, listingDraftKey, type ListingDraft } from "./listing-submission";
import { editorDraft, initialEditorDraft } from "./listing-editor-draft";
import { emptyVideoValue, type VideoValue } from "@/features/uploads/video-field";
import { savedVideoPosition } from "@/features/uploads/media-order";
import { useListingPhotos } from "./use-listing-photos";
import { draftMedia, forgetListing, loadListing, recoverMedia, saveListing, type StoredListing } from "./listing-draft-store";

type Status = "idle" | "saving" | "saved" | "failed";

export function useListingDraft({
  variant, initialCategory, initialListing, initialFieldOptions, resume, customerId, ownerChanged,
  submitting, submitLock, setNotice, setError, sessionLoading,
}: {
  variant: AdType;
  initialCategory?: string;
  initialListing?: EditableListing;
  initialFieldOptions: ListingFieldOption[];
  resume?: string;
  customerId?: number;
  ownerChanged: boolean;
  submitting: boolean;
  submitLock: React.RefObject<AbortController | null>;
  setNotice: (message: string) => void;
  setError: (message: string) => void;
  sessionLoading: boolean;
}) {
  const [draft, setDraft] = useState(() => initialEditorDraft(initialFieldOptions, initialListing, initialCategory));
  const requestId = useRef<string | undefined>(undefined);
  const dirty = useRef(false);
  const gallery = useListingPhotos(initialListing, submitting, setError, setNotice, () => { dirty.current = true; });
  const [editingTitle, setEditingTitle] = useState(false);
  const [videoValue, setVideoValue] = useState<VideoValue>(() => initialListing?.video
    ? { video: initialListing.video, position: savedVideoPosition(initialListing.video), removed: false, busy: false }
    : emptyVideoValue);
  const returnPath = "/ad/create?type=" + variant + (initialCategory ? "&category=" + initialCategory : "");
  const guestToken = useRef<string | undefined>(undefined);
  const guest = customerId === undefined;
  const draftKey = ownerChanged || sessionLoading || (guest && initialListing) ? ""
    : listingDraftKey(customerId ?? 0, variant, initialListing?.id, initialCategory);
  const [loaded, setLoaded] = useState<string>();
  const [status, setStatus] = useState<Status>("idle");
  const [stored, setStored] = useState<StoredListing | null>(null);
  const [savedDraft, setSavedDraft] = useState<ListingDraft | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const recoveryRef = useRef<HTMLElement>(null);
  const previousKey = useRef("");
  const version = useRef(0);
  const snapshot = useMemo(() => ({
    media: draftMedia(gallery.photos, videoValue),
    mediaId: crypto.randomUUID(),
  }), [gallery.photos, videoValue]);

  useEffect(() => {
    if (!draftKey) return;
    // An inline sign-in keeps the live editor mounted. Move its guest copy
    // only when the replacement in the account scope commits successfully.
    if (dirty.current) {
      setLoaded(draftKey);
      return;
    }
    let active = true;
    const fallback = draftStorage(draftKey);
    void loadListing(draftKey).then(saved => {
      if (!active) return;
      setStored(saved);
      setSavedDraft(saved?.draft ?? fallback);
    }).catch(() => {
      if (!active) return;
      setStatus("failed");
      setSavedDraft(fallback);
    }).finally(() => { if (active) setLoaded(draftKey); });
    return () => { active = false; };
  }, [draftKey]);

  useEffect(() => {
    if (unconfirmed || savedDraft) recoveryRef.current?.focus();
  }, [unconfirmed, savedDraft]);

  const loadingDraft = sessionLoading || (!!draftKey && loaded !== draftKey);
  const busy = videoValue.busy || !!gallery.rotation.busy;
  const pending = useRef(false);
  useEffect(() => {
    if (!draftKey || loadingDraft || unconfirmed || savedDraft || submitting || submitLock.current ||
        !dirty.current || busy) return;
    const id = ++version.current;
    const from = previousKey.current;
    pending.current = true;
    setStatus("saving");
    void saveListing(draftKey, { ...snapshot, draft, guest, editingTitle, requestId: requestId.current },
      !guest && from.startsWith("axtar:listing:v1:0:") ? from : undefined).then(() => {
      if (id !== version.current) return;
      previousKey.current = draftKey;
      pending.current = false;
      setStatus("saved");
      draftStorage(draftKey, null);
    }).catch(() => {
      if (id !== version.current) return;
      draftStorage(draftKey, { ...draft, offline: true });
      setStatus("failed");
    });
  }, [draftKey, loadingDraft, unconfirmed, savedDraft, submitting, submitLock, draft, guest, snapshot, editingTitle, busy]);

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!dirty.current || !(pending.current || busy || submitLock.current)) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy, submitLock]);

  // Keep an idempotency marker until the server gives a definite answer.
  function markSending() {
    ++version.current;
    draftStorage(draftKey, { requestId: requestId.current, ...draft });
    return saveListing(draftKey, { ...snapshot, draft, guest, editingTitle, requestId: requestId.current, uncertain: true })
      .catch(() => setStatus("failed"));
  }

  function clearDraft() {
    ++version.current;
    draftStorage(draftKey, null);
    return forgetListing(draftKey);
  }

  async function recoverDraft(restore: boolean) {
    if (restore && savedDraft) {
      if (stored) {
        const { pictures, video } = recoverMedia(stored.media, initialListing);
        gallery.replacePhotos(pictures);
        setVideoValue(video);
        setEditingTitle(stored.editingTitle);
      } else {
        setNotice("Mətn bərpa edildi. Şəkilləri və videonu yenidən seçin.");
      }
      dirty.current = true;
      requestId.current = savedDraft.requestId;
      setDraft(editorDraft(savedDraft));
    } else if (savedDraft) {
      if (!window.confirm("Qaralama və ona əlavə etdiyiniz fayllar silinsin?")) return;
      try { await clearDraft(); }
      catch { setStatus("failed"); }
      requestId.current = undefined;
    }
    setSavedDraft(null);
    setStored(null);
    setUnconfirmed(false);
  }

  useEffect(() => {
    if (customerId === undefined || initialListing || ownerChanged) return;
    const token = resume || guestToken.current;
    if (!token) return;
    const loginDraft = takeGuestListing(returnPath, token);
    guestToken.current = undefined;
    if (resume) window.history.replaceState(window.history.state, "", returnPath);
    if (!loginDraft || dirty.current) return;
    dirty.current = true;
    setDraft(editorDraft(loginDraft));
    setNotice("Məlumatlarınız bərpa olundu. Əlavə etdiyiniz faylları yenidən seçin.");
  }, [customerId, initialListing, ownerChanged, resume, returnPath, setNotice]);
  function openLogin() {
    if (dirty.current && !initialListing) guestToken.current = saveGuestListing(returnPath, draft);
    const next = guestToken.current ? returnPath + "&resume=" + guestToken.current : returnPath;
    openLoginModal({ next });
  }
  const uncertain = stored ? stored.uncertain : !!savedDraft && !savedDraft.offline;
  return { draft, setDraft, dirty, requestId, draftKey, savedDraft, unconfirmed, setUnconfirmed, uncertain,
    recoveryRef, recoverDraft, openLogin, loadingDraft, status, gallery, videoValue, setVideoValue,
    editingTitle, setEditingTitle, markSending, clearDraft, stored };
}
