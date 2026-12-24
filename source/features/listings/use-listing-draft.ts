import { useEffect, useRef, useState } from "react";
import type { EditableListing, ListingFieldOption } from "./edit-api";
import type { AdType } from "./ad-types";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { saveGuestListing, takeGuestListing, draftStorage, listingDraftKey, type ListingDraft } from "./listing-submission";
import { editorDraft, initialEditorDraft } from "./listing-editor-draft";

export function useListingDraft({
  variant, initialCategory, initialListing, initialFieldOptions, resume, customerId, ownerChanged,
  submitting, submitLock, setNotice,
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
}) {
  const [draft, setDraft] = useState(() => initialEditorDraft(initialFieldOptions, initialListing, initialCategory));
  const requestId = useRef<string | undefined>(undefined);
  const returnPath = "/ad/create?type=" + variant + (initialCategory ? "&category=" + initialCategory : "");
  const guestToken = useRef<string | undefined>(undefined);
  const draftKey = !ownerChanged && customerId !== undefined ? listingDraftKey(customerId, variant, initialListing?.id, initialCategory) : "";
  const [savedDraft, setSavedDraft] = useState<ListingDraft | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const recoveryRef = useRef<HTMLElement>(null);
  useEffect(() => {
    requestId.current = undefined;
    setSavedDraft(draftKey ? draftStorage(draftKey) : null);
    setUnconfirmed(false);
  }, [draftKey]);
  useEffect(() => {
    if (unconfirmed) recoveryRef.current?.focus();
  }, [unconfirmed]);
  const dirty = useRef(false);
  useEffect(() => {
    if (!draftKey || unconfirmed || savedDraft || submitting) return;
    function saveOffline() {
      if (!dirty.current || submitLock.current) return;
      draftStorage(draftKey, { requestId: requestId.current, ...draft, offline: true });
    }
    function warn(event: BeforeUnloadEvent) {
      if (!dirty.current || submitLock.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    if (!navigator.onLine) saveOffline();
    window.addEventListener("offline", saveOffline);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("offline", saveOffline);
      window.removeEventListener("beforeunload", warn);
    };
  }, [draftKey, unconfirmed, savedDraft, submitting, draft, submitLock]);
  function recoverDraft(restore: boolean) {
    if (restore && savedDraft) {
      dirty.current = true;
      requestId.current = savedDraft.requestId;
      setDraft(editorDraft(savedDraft));
      setNotice("Qaralama bərpa edildi. Şəkilləri və videonu yoxlayın, yeni faylları yenidən seçin.");
    } else {
      if (savedDraft) requestId.current = undefined;
      draftStorage(draftKey, null);
    }
    setSavedDraft(null);
    setUnconfirmed(false);
  }
  useEffect(() => {
    if (customerId === undefined || initialListing || ownerChanged) return;
    const token = resume || guestToken.current;
    if (!token) return;
    const snapshot = takeGuestListing(returnPath, token);
    guestToken.current = undefined;
    if (resume) window.history.replaceState(window.history.state, "", returnPath);
    if (!snapshot || dirty.current) return;
    dirty.current = true;
    setDraft(editorDraft(snapshot));
    setNotice("Məlumatlarınız bərpa olundu. Əlavə etdiyiniz faylları yenidən seçin.");
  }, [customerId, initialListing, ownerChanged, resume, returnPath, setNotice]);
  function openLogin() {
    if (dirty.current && !initialListing) {
      guestToken.current = saveGuestListing(returnPath, draft);
    }
    const next = guestToken.current ? returnPath + "&resume=" + guestToken.current : returnPath;
    openLoginModal({ next });
  }
  return { draft, setDraft, dirty, requestId, draftKey, savedDraft, unconfirmed, setUnconfirmed,
    recoveryRef, recoverDraft, openLogin };
}
