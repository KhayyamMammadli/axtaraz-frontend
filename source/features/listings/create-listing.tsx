"use client";

import { useClientReady } from "@/components/use-client-ready";
import { PublicPreview } from "@/components/public-preview";
import { DescriptionPicker } from "./description-picker";
import { ListingTerms } from "./listing-terms";
import { ListingGuestAccess } from "./listing-guest-access";
import { ListingDescriptionField } from "./listing-description-field";
import { descriptionLimit } from "./listing-description";
import { ProductDetail } from "./product-detail";
import { editorDefaults, editorProblem } from "./listing-editor-fields";
import { discountTerms } from "./discount";
import { isJobCategory } from "@/features/search/price-range";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ListingAllowanceHint } from "../ownerships/listing-allowance-hint";
import { readAllowance } from "../ownerships/listing-allowance";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { usePlaces } from "./use-places";
import { ListingAddressSection } from "./listing-address-section";
import { listingCityOptions, propertyLocationEditor } from "./property-location-editor";
import { PlateNumberFields } from "./plate-number-fields";
import { PlatePreview } from "./plate-preview";
import { PlateLayoutControl } from "./plate-viewer";
import { MobileNumberFields } from "./mobile-number-fields";
import { MobileNumberPreview } from "./mobile-number-preview";
import { electronicsLayout } from "./electronics-posting";
import { phoneDefaults } from "./phone-specifications";
import { listingMediaCount } from "./listing-media";
import { ListingMediaEditor } from "./listing-photo-editor";
import { CustomSelect } from "@/components/custom-select";
import type { EditableListing, ListingFieldOption } from "./edit-api";
import { AD_TYPES, type AdType } from "./ad-types";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { deleteVideo, uploadVideo } from "@/features/uploads/upload-video";
import { listingVideoLimit, videoLimitError } from "@/features/uploads/video-duration";
import { accountSignal } from "@/features/auth/account-scope";
import { useSession } from "@/features/auth/session";
import { samePhone } from "@/features/auth/phone";
import { isNumericFilterDraft, normalizeFilterNumber } from "@/features/search/filter-number";
import { listingContact } from "./listing-contact";
import { validLostInterval, draftStorage, listingResult } from "./listing-submission";
import { ArrowLeft, ArrowRight, Eye, ChevronRight, Gift, X } from "lucide-react";
import Link from "next/link";
import { listingEditorValues, listingPayload, listingPreview } from "./listing-editor-draft";
// Load shared editor styles before the category field imports the listing-specific styles.
import editor from "@/components/editor-layout.module.css";
import styles from "./create-listing.module.css";
import { DeliveryPicker } from "./delivery-picker";
import { deliverySchema, readDelivery, writeDelivery } from "./delivery-options";
import { postingChoices } from "./category-choices";
import { ListingCategoryPicker } from "./listing-category-picker";
import { ListingCategoryField } from "./listing-category-field";
import { attributeKey, documentPair, fieldText, groupPostingFields, hasOptionalDetails, postingDestination, postingDetailsTitle, saleChange, splitSaleFields, suggestedTitle, visiblePostingFields } from "./posting-fields";
import { postingCombination, postingDetailGroups, withPostingTitle } from "./posting-steps";
import { CombinedChoice, DocumentChoice, SuggestedValue } from "./posting-controls";
import { postingTopic } from "./catalog-additions";
import { deviceBrands, deviceTitles, productKinds } from "./electronics-catalog";
import { modelSuggestions, phoneSuggestions } from "./posting-models";
import { choiceLabel, selectedServices } from "./promotion-tariffs";
import { useListingBusiness } from "../ownerships/use-listing-business";
import { usePromotionCatalog } from "./use-promotion-catalog";
import { PromotionPicker } from "./promotion-picker";
import { updateIntent } from "./promotion-intent";
import { useListingDraft } from "./use-listing-draft";


/** A stable default: a new [] on every render would restart the loading of the category inputs */
const NO_FIELD_OPTIONS: ListingFieldOption[] = [];
export function CreateListing({ variant = AD_TYPES.OFFER, initialListing, initialCategory, resume, initialFieldOptions = NO_FIELD_OPTIONS }: {
  variant?: AdType;
  initialListing?: EditableListing;
  initialCategory?: string;
  resume?: string;
  initialFieldOptions?: ListingFieldOption[];
}) {
  const router = useRouter();
  const categories = useBusinessOptions("product-categories");
  const cities = useBusinessOptions("cities");
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef<AbortController | null>(null);
  const ready = useClientReady();
  const { customer, loading: sessionLoading } = useSession();
  const loggedIn = Boolean(customer);
  const customerId = customer?.id;
  const account = accountSignal();
  // Bind at first sign-in, including a guest finishing the form. A later switch
  // must invalidate the draft before any offline save runs for the new account.
  const [owner, setOwner] = useState<{ id: number; account: AbortSignal }>();
  useEffect(() => {
    if (!owner && customerId !== undefined) setOwner({ id: customerId, account });
  }, [account, customerId, owner]);
  const ownerChanged = !!owner && (owner.id !== customerId || owner.account.aborted);
  useEffect(() => () => submitLock.current?.abort(), [customerId]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { draft, setDraft, dirty, requestId, draftKey, savedDraft, unconfirmed, setUnconfirmed,
    recoveryRef, recoverDraft, openLogin, loadingDraft, status, gallery, videoValue, setVideoValue, editingTitle,
    setEditingTitle, markSending, clearDraft, uncertain, stored } = useListingDraft({
    variant, initialCategory, initialListing, initialFieldOptions, resume, customerId, ownerChanged,
    submitting, submitLock, setNotice, setError, sessionLoading,
  });
  const { data, subway, rewardEnabled, plateDraft, plateLayout, mobileNumberDraft } = draft;
  const { photos, pickerRef, uploadPhotos } = gallery;
  const [mobileViewport, setMobileViewport] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [accessVisible, setAccessVisible] = useState(false);
  const guest = !initialListing && !loggedIn;
  const [showAccess, setShowAccess] = useState(false);
  function showAccount() {
    if (!guest) return openLogin();
    if (showAccess) focusAccount();
    else setShowAccess(true);
  }
  useEffect(() => {
    if (guest && showAccess) focusAccount();
  }, [guest, showAccess]);
  function focusAccount() {
    const panel = document.getElementById("listing-access");
    if (!panel) return;
    panel.scrollIntoView({ block: "center" });
    const input = Array.from(panel.querySelectorAll<HTMLInputElement>("input:enabled"))
      .find(item => item.getClientRects().length > 0);
    input?.focus({ preventScroll: true });
  }
  const previewRef = useRef<HTMLElement>(null);
  const previewTrigger = useRef<HTMLButtonElement>(null);
  const previewBack = useRef<HTMLButtonElement>(null);
  const editorRef = useRef<HTMLFormElement>(null);
  const editorScroll = useRef(0);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => { setMobileViewport(media.matches); if (!media.matches) setPreviewOpen(false); };
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!previewOpen || !mobileViewport) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    previewRef.current?.scrollTo(0, 0);
    previewBack.current?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { closePreview(); }
      if (event.key === "Tab") {
        const buttons = previewRef.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])");
        const first = buttons?.[0], last = buttons?.[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", key); };
  }, [previewOpen, mobileViewport]);
  function closePreview() {
    setPreviewOpen(false);
    requestAnimationFrame(() => {
      window.scrollTo(0, editorScroll.current);
      previewTrigger.current?.focus({ preventScroll: true });
    });
  }
  function publishPreview() {
    closePreview();
    requestAnimationFrame(() => editorRef.current?.requestSubmit());
  }
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace(loggedIn);
  // Video: uploaded in parts with a progress bar and converted by the server before the ad is sent
  const videoLimit = listingVideoLimit(data.category, draft.postingTopic, draft.fieldValues);
  const pendingUrl = videoValue.pending?.url;
  useEffect(() => () => { if (pendingUrl) URL.revokeObjectURL(pendingUrl); }, [pendingUrl]);
  const frameUrl = videoValue.frame?.url;
  useEffect(() => () => { if (frameUrl) URL.revokeObjectURL(frameUrl); }, [frameUrl]);
  const videoDuration = videoValue.pending?.duration ?? videoValue.video?.duration ?? 0;
  const invalidVideo = videoDuration > videoLimit &&
    (!!videoValue.pending || videoValue.video?.id !== initialListing?.video?.id);
  const [categoryFields, setFieldOptions] = useState(initialFieldOptions);
  const phone = useMemo(() => initialListing || variant !== "offer"
    ? undefined : phoneDefaults(data.category, categoryFields, draft.fieldValues),
    [initialListing, variant, data.category, categoryFields, draft.fieldValues]);
  const answers = phone?.count ? { ...draft.fieldValues, ...phone.defaults } : draft.fieldValues;
  const sale = splitSaleFields(categoryFields);
  const deliveryToggle = deliverySchema([...sale.delivery, ...sale.shipping])?.toggle;
  // New offers default to no delivery. Never overwrite an unanswered field in a legacy ad.
  const fieldValues = !initialListing && variant === AD_TYPES.OFFER && deliveryToggle &&
    !answers[deliveryToggle] && !answers[155] && !answers[154] && !draft.deliveryNote
    ? { ...answers, [deliveryToggle]: "0" } : answers;
  const values = withPostingTitle(listingEditorValues({ ...draft, fieldValues }, variant, categoryFields), !!initialListing || editingTitle);
  const { typeConfig, isLost, priceLabel, plateCategory, mobileNumberCategory, shortMobileForm,
    generatedCover, validPlate, mobileNumber, fieldOptions, periodField, selectedIndex,
    operatorField, editorFieldOptions, valueForField, attributeError } = values;

  const [fieldsLoading, setFieldsLoading] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [fieldAttempt, setFieldAttempt] = useState(0);
  useEffect(() => {
    if (!data.category) return;
    if (!fieldAttempt && initialListing && data.category === String(initialListing.categoryId) && initialFieldOptions.length) {
      setFieldsLoading(false);
      setFieldOptions(initialFieldOptions);
      return;
    }
    const controller = new AbortController();
    setFieldsLoading(true); setFieldError("");
    fetch(`/api/ad-options/${encodeURIComponent(data.category)}`, { signal: controller.signal })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data)) throw new Error(payload.message || "Kateqoriya xüsusiyyətləri yüklənmədi.");
        if (controller.signal.aborted) return;
        setFieldOptions(payload.data);
        if (initialListing && data.category === String(initialListing.categoryId)) {
          const defaults = editorDefaults(data.category, payload.data, initialListing.property, initialListing.salaryPeriod,
            initialListing.productInputs, initialListing.callSchedule);
          setDraft(current => ({ ...current, fieldValues: { ...defaults, ...current.fieldValues } }));
        }
      }).catch(error => { if (!controller.signal.aborted) setFieldError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setFieldsLoading(false); });
    return () => controller.abort();
  }, [initialListing, initialFieldOptions, data.category, fieldAttempt, setDraft]);
  const [stores, setStores] = useState<{ id: number; title: string; main_image_full?: string; mobile_number?: string }[]>([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const [storesError, setStoresError] = useState("");
  const [storesAttempt, setStoresAttempt] = useState(0);
  useEffect(() => {
    setStores([]);
    if (!customer) { setStoresLoading(false); return; }
    const controller = new AbortController();
    setStoresLoading(true);
    setStoresError("");
    void fetch("/api/my/ownerships?view=businesses", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data)) throw new Error("Invalid stores");
        if (!controller.signal.aborted) setStores(payload.data);
      })
      .catch(() => { if (!controller.signal.aborted) setStoresError("Bizneslər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setStoresLoading(false); });
    return () => controller.abort();
  }, [customer, storesAttempt]);
  const categoryOptions = useMemo(() => {
    const choices = postingChoices(categories.options, data.category);
    if (initialListing && data.category === String(initialListing.categoryId) && !choices.some(item => item.value === data.category)) {
      choices.push({ value: data.category, label: `Kateqoriya №${data.category}`, currentOnly: true });
    }
    return choices;
  }, [categories.options, data.category, initialListing]);
  const stations = usePlaces("subways/1", data.city === "1" && Boolean(subway));
  const categoryLabel = categoryOptions.find(option => option.value === data.category && option.topic === draft.postingTopic)?.label || "";
  const storeOptions = [{ value: "personal", label: "Şəxsi elan" }, ...stores.map(store => ({ value: String(store.id), label: store.title }))];
  if (initialListing?.ownershipId && !storeOptions.some(store => store.value === String(initialListing.ownershipId))) {
    storeOptions.push({ value: String(initialListing.ownershipId), label: `Biznes №${initialListing.ownershipId}` });
  }

  function updateData(patch: Partial<typeof data>) {
    setDraft(current => ({ ...current, data: { ...current.data, ...patch } }));
  }
  const field = (key: keyof typeof data) => ({
    value: data[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      updateData({ [key]: event.target.value }),
  });
  const quotaBusiness = !initialListing && customerId && stores.some(item => String(item.id) === data.store)
    ? Number(data.store) : undefined;

  const promotionCatalog = usePromotionCatalog();
  const businessInfo = useListingBusiness(quotaBusiness, customerId);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (gallery.rotation.busy || ownerChanged || account.aborted || submitLock.current || savedDraft || unconfirmed) return;
    setNotice("");
    if (!loggedIn) {
      showAccount();
      return;
    }
    if (!traceId) { setError("Yükləmə sessiyasının hazırlanmasını gözləyin."); return; }
    if (plateCategory && !validPlate) { setError("Qeydiyyat nişanını tam daxil edin."); return; }
    if (mobileNumberCategory && !mobileNumber) { setError("Mobil nömrənin prefiksini və son 7 rəqəmini daxil edin."); return; }
    // The existing product contract requires a numeric price even for lost items.
    const normalizedPrice = isLost ? String(initialListing?.price ?? 0) : normalizeFilterNumber(data.price, "decimal");
    const reward = normalizeFilterNumber(data.reward, "decimal");
    if (normalizedPrice === undefined) { setError(isJobCategory(data.category) ? "Maaşı rəqəmlə daxil edin." : "Qiyməti rəqəmlə daxil edin."); return; }
    if (!generatedCover && !photos.length) { setError("Minimum 1 şəkil əlavə edin."); pickerRef.current?.focus(); return; }
    if (invalidVideo) { setError(videoLimitError(videoLimit)); return; }
    if (videoValue.pending?.soundError) { setError("Videonun səsini saxlamağı təsdiqləyin və ya başqa video seçin."); return; }
    if (videoValue.busy) { setError("Video hələ yüklənir və ya emal olunur. Hazır olanda elanı göndərin."); return; }

    if (data.description.length > descriptionLimit) { setError(`Təsviri ${descriptionLimit} simvola qədər qısaldın.`); return; }
    if (!categoryLabel || !cities.options.some(option => option.value === data.city)) { setError("Kateqoriya və şəhər seçin."); return; }
    if (isLost && !validLostInterval(data.lostAt, data.approximateAt)) { setError("İtmə vaxtı Bakı vaxtı ilə gələcəkdə ola bilməz. Aralığın sonu başlanğıcdan əvvəl olmamalıdır."); return; }
    if (isLost && rewardEnabled && !(Number(reward) > 0)) { setError("Mükafat məbləğini daxil edin."); return; }
    if (fieldsLoading || fieldError) { setError(fieldError || "Kateqoriya xüsusiyyətləri yüklənir, bir az gözləyin."); return; }
    const validation = editorProblem(data.category, fieldOptions, fieldValues) ?? attributeError;
    if (validation) {
      const details = editorRef.current?.querySelector<HTMLDetailsElement>("[data-attributes]");
      if (details) {
        details.open = true;
        details.querySelectorAll("details").forEach(group => { group.open = true; });
        details.scrollIntoView({ block: "center" });
      }
      setError(validation);
      return;
    }
    const missing = fieldOptions.filter(option => option.required && !valueForField(option));
    if (missing.length) {
      setError(`Doldurulmalı sahələr: ${missing.map(option => option === placement?.field ? "Ünvan" : option.title).join(", ")}`);
      document.getElementById(missing[0] === placement?.field ? "listing-address" : `listing-field-${missing[0].id}`)?.focus();
      return;
    }

    requestId.current ??= crypto.randomUUID();
    const author = customerId;
    if (!author) return;
    const request = new AbortController();
    submitLock.current = request;
    const signal = AbortSignal.any([account, request.signal]);
    setSubmitting(true);
    setError("");
    let completed = false;
    let awaitingConfirmation = false;
    draftStorage(draftKey, { ...draft, offline: true });
    const slowRequest = window.setTimeout(() => {
      setNotice("Göndəriş davam edir. Təkrar göndərməyə ehtiyac yoxdur.");
    }, 8000);
    try {
      if (quotaBusiness) {
        const remaining = await readAllowance(quotaBusiness, AbortSignal.any([signal, AbortSignal.timeout(6500)]));
        signal.throwIfAborted();
        if (remaining === 0) throw new Error("Bu biznesin elan limiti bitib. Paketi yeniləyin və ya başqa biznes seçin.");
      }
      const images = await uploadPhotos(traceId, values, signal);
      signal.throwIfAborted();
      let submittedVideo = videoValue;
      if (videoValue.pending) {
        const { file, duration } = videoValue.pending;
        let started: string | undefined;
        window.clearTimeout(slowRequest);
        setNotice("Video yüklənir…");
        try {
          const video = await uploadVideo(file, {
            signal, maxSeconds: videoLimit, browserDuration: duration, posterTime: generatedCover ? undefined : videoValue.frame?.time,
            onStarted: id => { started = id; },
            onRetry: (part, remaining) => setNotice(`Videonun ${part}-ci hissəsi yenidən göndərilir. Qalan cəhd: ${remaining}`),
            onProgress: (percent, phase) => {
              if (!signal.aborted) setNotice(phase === "processing" ? "Video hazırlanır…" : `Video yüklənir · ${percent}%`);
            },
          });
          signal.throwIfAborted();
          const { original, hasAudio } = videoValue.pending;
          submittedVideo = { ...videoValue, pending: undefined, video, draftSource: { file, duration, original, hasAudio } };
          // A retry after a rejected listing must reuse the completed upload.
          setVideoValue(submittedVideo);
        } catch (error) {
          if (started && !account.aborted) void deleteVideo(started);
          throw error;
        }
      }
      setNotice(initialListing ? "Dəyişikliklər saxlanılır…" : "Elan göndərilir…");
      signal.throwIfAborted();
      await markSending();
      signal.throwIfAborted();
      awaitingConfirmation = true;
      const response = await fetch(initialListing ? `/api/my/ads/${initialListing.id}` : "/api/my/ads", {
        method: initialListing ? "PUT" : "POST",
        signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
        headers: { "Content-Type": "application/json", "Idempotency-Key": requestId.current },
        body: JSON.stringify(listingPayload(values, {
          initialListing, images, traceId, normalizedPrice, reward, videoValue: submittedVideo,
        })),
      });
      const result = await listingResult(response);
      signal.throwIfAborted();
      if (result.state === "unknown") {
        setUnconfirmed(true);
        return;
      }
      awaitingConfirmation = false;
      if (result.state === "rejected") {
        requestId.current = undefined;
        draftStorage(draftKey, { ...draft, offline: true });
        throw new Error(result.message);
      }
      completed = true;
      dirty.current = false;
      await clearDraft().catch(() => undefined);
      const reminderFailed = !initialListing && author && draft.promotion &&
        !updateIntent(author, requestId.current, { productId: result.productId, title: values.listingTitle, businessId: quotaBusiness ?? null, level: draft.promotion, days: draft.promotionDays ?? 1 });
      router.replace(initialListing ? "/account/listings?status=REWORK&updated=1" :
        "/account/listings?status=PENDING&created=1" + (reminderFailed ? "&reminder=failed" : ""));
      router.refresh();
    } catch (error) {
      if (signal.aborted) return;
      if (awaitingConfirmation) setUnconfirmed(true);
      else setError(error instanceof Error ? error.message : initialListing ? "Elan yenilənmədi." : "Elan yaradılmadı.");
    } finally {
      window.clearTimeout(slowRequest);
      if (!completed) {
        submitLock.current = null;
        setSubmitting(false);
        setNotice("");
      }
    }
  }
  // A guest who has just confirmed the number of the registration: the ad goes to the check without another click
  const verifyingPhone = useRef("");
  const rememberVerifying = useCallback((phone: string) => { verifyingPhone.current = phone; }, []);
  const sessionPhone = customer?.mobile_number;
  const formReady = Boolean(traceId) && owner !== undefined && !fieldsLoading && !savedDraft;
  useEffect(() => {
    if (!sessionPhone || !verifyingPhone.current || !formReady) return;
    const confirmed = samePhone(sessionPhone, verifyingPhone.current);
    verifyingPhone.current = "";
    if (confirmed) editorRef.current?.requestSubmit();
  }, [sessionPhone, formReady]);
  const answersByCategory = useRef(new Map<string, Pick<typeof draft, "fieldValues" | "deliveryNote" | "attributeLines">>());
  const choosingCategory = !initialListing && !data.category;
  const categoryField = <div className={styles.full}><label htmlFor="listing-category" className="sr-only">Kateqoriya seçimi <em>*</em></label><ListingCategoryPicker value={data.category} topic={draft.postingTopic} onChange={(choice, topic) => {
    const value = choice === data.category ? choice : postingDestination(choice, categoryOptions);
    if (value === data.category) {
      if (topic !== draft.postingTopic) {
        dirty.current = true;
        setDraft(current => ({ ...current, postingTopic: topic }));
      }
      return;
    }
    const titles = fieldOptions.filter(option => valueForField(option)).map(option => option.title);
    if (titles.length && !window.confirm(`Yeni kateqoriyada yalnız uyğun xüsusiyyətlər göstəriləcək. Geri qayıtsanız, seçimləriniz bərpa ediləcək: ${titles.join(", ")}. Davam edirsiniz?`)) return;
    dirty.current = true;
    // Different product types reuse IDs for unrelated models, sizes and variants.
    setEditingTitle(false);
    answersByCategory.current.set(data.category, { fieldValues: draft.fieldValues, deliveryNote: draft.deliveryNote, attributeLines: draft.attributeLines });
    const previousAnswers = answersByCategory.current.get(value);
    setDraft(current => ({ ...current, data: { ...current.data, category: value }, postingTopic: topic,
      fieldValues: previousAnswers?.fieldValues ?? {}, attributeLines: previousAnswers?.attributeLines, deliveryNote: previousAnswers?.deliveryNote }));
    if (choosingCategory) window.scrollTo({ top: 0, behavior: "instant" });
    setFieldOptions([]);
    setFieldError("");
    setFieldAttempt(0);
  }} options={categoryOptions} disabled={categories.loading || !!categories.error} loading={categories.loading}/>{categories.error && <p role="alert">{categories.error} <button type="button" onClick={categories.retry}>Yenidən cəhd et</button></p>}</div>;
  const numberField = <div className={styles.full}>
    <fieldset className={styles.plateFieldset}>
      <legend>Elana qoyulan mobil nömrə <em>*</em></legend>
      <MobileNumberFields number={mobileNumberDraft} onChange={value => { dirty.current = true; setDraft(current => ({ ...current, mobileNumberDraft: value })); }} hintId="listing-mobile-number-hint" />
      <p id="listing-mobile-number-hint" className={styles.help}>Tam nömrəni yapışdıra bilərsiniz.</p>
    </fieldset>
  </div>;
  const cityOptions = listingCityOptions(data.category, cities.options);
  const selectedCity = cityOptions.find(city => city.value === data.city);
  const cityLabel = selectedCity?.label ?? "";
  const placement = propertyLocationEditor(draft, fieldOptions, selectedCity?.region ?? cityLabel);
  const { product: characteristics, terms, shipping, condition, delivery: toggles } = splitSaleFields(editorFieldOptions.filter(
    option => option !== placement?.field && !(shortMobileForm && option === operatorField)
  ));
  const pair = documentPair(characteristics, data.category);
  const { main, extra } = groupPostingFields(characteristics.filter(f => f !== pair?.status), data.category);
  const visibleMain = visiblePostingFields(data.category, main, valueForField);
  const combination = postingCombination(values, visibleMain);
  const { basic, sections } = postingDetailGroups(data.category, extra);
  const device = electronicsLayout(data.category);
  const detailNames = device ? [...basic.map(f => f.title), ...sections.map(section => section.title)]
    : extra.map(f => f === pair?.document ? "Sənəd" : f.title);
  const wideFirst = ["Cins", "Məhsul kateqoriyası", "Fəaliyyət sahəsi"].includes(visibleMain[0]?.title);
  const visiblePeriod = periodField && (data.category !== "166" || periodField.required || data.price.trim() || valueForField(periodField))
    ? periodField : undefined;
  const brand = characteristics.find(f => f.title === "Marka");
  const model = characteristics.find(f => f.title === "Model" && !f.options.length);
  const brandText = fieldText(values, brand);
  const productKind = device && characteristics.find(f =>
    ["Məhsul kateqoriyası", "Avadanlıq kateqoriyası", "Aksesuar növü", "Mövzu"].includes(f.title));
  const kind = fieldText(values, productKind) || postingTopic(data.category, draft.postingTopic)?.title || "";
  const models = modelSuggestions(data.category, brandText, kind);
  const titleOptions = device && !model ? deviceTitles(data.category, kind, brandText) : [];
  const automaticTitle = !generatedCover && !data.title && values.listingTitle;
  const suggestion = !automaticTitle && suggestedTitle(values, cityLabel);
  const extraCount = extra.filter(f => valueForField(f) || (f === pair?.document && valueForField(pair.status))).length;
  const compactAddress = !placement || (!isLost && !placement.field?.required && hasOptionalDetails(data.category));
  const addressSection = <ListingAddressSection key={data.category} cities={{ ...cities, options: cityOptions }} draft={draft} setDraft={setDraft}
    placement={placement} compact={shortMobileForm || (!initialListing && compactAddress)} pending={fieldsLoading || !!fieldError}
    onEdit={() => { dirty.current = true; }}/>;
  const descriptionPicker = data.category && !fieldsLoading && !fieldError && (!isLost || ["48", "116"].includes(data.category))
    ? <DescriptionPicker lines={draft.attributeLines} key={draft.postingTopic ?? data.category} topic={draft.postingTopic} category={data.category} values={fieldValues}
        variant={variant} nativeIds={fieldOptions.map(option => option.id)}
        nativeKeys={new Set(categoryFields.flatMap(f => [f.title, attributeKey(f, data.category) ?? ""]))}
        description={data.description} onChange={attributeLines => { dirty.current = true; setDraft(current => ({ ...current, attributeLines })); }}/>
    : null;
  const storeField = storeOptions.length > 1 || storesError || storesLoading ? <div data-floating><label htmlFor="listing-store">Biznes</label><CustomSelect id="listing-store" name="store" label="Biznes" value={data.store} onChange={value => updateData({ store: value })} disabled={storesLoading} options={storeOptions}/>{quotaBusiness && <ListingAllowanceHint info={businessInfo}/>}{storesError && <p role="alert">{storesError} <button type="button" onClick={() => setStoresAttempt(value => value + 1)}>Yenidən cəhd et</button></p>}</div> : null;
  const mediaField = <>
    {invalidVideo && <p role="alert">{videoLimitError(videoLimit)}</p>}
    <ListingMediaEditor gallery={gallery} generatedCover={generatedCover} maxSeconds={videoLimit} value={videoValue}
      onChange={next => { dirty.current = true; setVideoValue(next); }} disabled={submitting}
      savedVideoId={initialListing?.video?.id}/>
  </>;
  const fieldsStatus = fieldsLoading ? <LoadingSpinner label="Xüsusiyyətlər yüklənir"/>
    : fieldError ? <p role="alert">{fieldError} <button type="button" onClick={() => { setFieldError(""); setFieldAttempt(current => current + 1); }}>Yenidən cəhd et</button></p> : null;
  const traceStatus = !traceId && (traceError
    ? <p role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p>
    : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>);
  const publishLabel = initialListing ? "Dəyişiklikləri saxla" : "Elanı yerləşdir";
  const publishDisabled = !!gallery.rotation.busy || submitting || !!savedDraft || unconfirmed || videoValue.busy || (loggedIn && !traceId);
  const publishText = submitting ? "Göndərilir…" : videoValue.busy ? "Video hazırlanır…"
    : guest ? "Davam et" : !loggedIn ? "Daxil ol" : publishLabel;
  const editorTitle = shortMobileForm
    ? initialListing ? "Mobil nömrə elanını redaktə et" : "Mobil nömrə elanı yerləşdir"
    : initialListing ? typeConfig.editTitle : typeConfig.createTitle;
  const selectedStore = stores.find(item => String(item.id) === data.store);
  const business = data.store && data.store !== "personal"
    ? selectedStore ?? { title: "Seçilmiş biznes" }
    : undefined;
  const { name: accountName, phone: personalPhone } = listingContact(customer, initialListing?.phone, business);
  const contactField = fieldOptions.find(option => option.code === "contact_number" && option.options.length);
  const chosenNumber = contactField?.options.find(option => option.index === selectedIndex(contactField))?.value;
  const contactPhone = chosenNumber || selectedStore?.mobile_number || personalPhone;
  const ownerLogo = business ? selectedStore?.main_image_full : customer?.logo;
  const avatar = ownerLogo ? <img className={styles.avatar} src={ownerLogo} alt="" width={40} height={40}/> : null;
  const contactSummary = (
    <div className={styles.contactSummary}>
      {loggedIn ? <>
        {avatar}<strong>{[accountName, contactPhone].filter(Boolean).join(" · ")}</strong>
        <p>{contactField ? "Seçilən nömrə yalnız bu elan üçün istifadə olunur." : "Əlaqə məlumatları sahibin profilindən götürülür."}</p>
      </> : <p>Elanı yerləşdirmək və əlaqə məlumatlarınızı görmək üçün daxil olun.</p>}
    </div>
  );
  const previousPrice = initialListing?.price;
  const newPrice = data.price.replace(",", ".");
  const delta = previousPrice != null && newPrice && Number.isFinite(Number(newPrice)) ? Number(newPrice) - Number(previousPrice) : 0;
  const priceChange = delta !== 0 && Number.isFinite(delta) && <small>Əvvəl {previousPrice} ₼ · fərq {delta > 0 ? "+" : ""}{Number(delta.toFixed(2))} ₼</small>;
  const discountHint = delta < 0 && Number(newPrice) > 0 && variant === "offer" && !isJobCategory(data.category) &&
    <p className={`${styles.full} ${styles.help}`}>Endirim nişanı pulsuzdur. Əvvəlki qiymət ən azı 72 saat qüvvədə olmalıdır.
      Yeni qiymət son 30 günün ən aşağı qiymətindən ən azı {discountTerms(data.category)}% və 1 ₼ aşağı olduqda nişan 7 günədək görünür.</p>;
  const publishControls = <>
    {notice && <p className={styles.info} role="status">{notice}</p>}
    {!initialListing && !mobileViewport && <ListingTerms/>}
    <button className={styles.submit} type={loggedIn ? "submit" : "button"} onClick={loggedIn ? undefined : openLogin}
      disabled={publishDisabled} aria-busy={submitting}>{publishText} <ArrowRight size={21}/></button>
  </>;

  function changeAnswers(answers: Record<number, string>) {
    dirty.current = true;
    setDraft(current => ({ ...current, fieldValues: { ...current.fieldValues, ...answers } }));
  }

  function renderCategoryField(option: ListingFieldOption) {
    if (pair && option === pair.document) {
      return <DocumentChoice key={option.id} pair={pair} editor={values} change={changeAnswers}/>;
    }
    const suggestions = option === model ? models
      : option === brand ? deviceBrands(data.category, kind)
      : option.id === 46 ? productKinds(data.category, kind)
      : phoneSuggestions(data.category, option.id);
    if (!option.options.length && suggestions?.length) {
      return <SuggestedValue key={[option.id, kind, option === model ? brandText : ""].join(":")} field={option} suggestions={suggestions} value={fieldValues[option.id] ?? ""}
        onChange={text => changeAnswers({ [option.id]: text, ...(option === brand && model && brandText && text !== brandText ? { [model.id]: "" } : {}) })}/>;
    }
    const roomRental = data.category === "79" && attributeKey(option, data.category) === "topic" && option.options.length === 1;
    const label = roomRental ? "Kirayə növü" : data.category === "30" && option.id === 151 ? "Məhsul növü" : undefined;
    return <ListingCategoryField key={option.id} option={label ? { ...option, title: label } : option}
      modelResolution={option.id === 271 && option.title === "Qətnamə" ? phone?.pixels : undefined} values={values}
      onScheduleChange={() => { dirty.current = true; }}
      onChange={value => changeAnswers({
        ...saleChange(option, value, categoryFields),
        ...(option === productKind && kind && value !== selectedIndex(option)
          ? data.category === "70" ? { 46: "" }
            : brand && model ? { [brand.id]: "", [model.id]: "" } : {} : {}),
        ...(option === brand && model && brandText && value !== selectedIndex(option) ? { [model.id]: "" } : {}),
      })}/>;
  }

  const schema = deliverySchema([...toggles, ...sale.shipping]);
  const selection = schema && readDelivery(schema, fieldValues, draft.deliveryNote);
  const saleFields = (terms.length > 0 || shipping.length > 0) && (
    <div className={styles.saleFields} data-sale-terms role="group" aria-label="Satış şərtləri">
      {schema && selection ? <div className={styles.primaryFields}>
        {condition.map(renderCategoryField)}
        <DeliveryPicker key={data.category} value={selection.choice} legacy={selection.legacy} onChange={choice => {
          const { answers, note } = writeDelivery(schema, choice);
          dirty.current = true;
          setDraft(current => ({ ...current, deliveryNote: note, fieldValues: { ...current.fieldValues, ...answers } }));
        }}/>
      </div> : <>
        {terms.length > 0 && <div className={styles.primaryFields}>{terms.map(renderCategoryField)}</div>}
        {shipping.length > 0 && <div className={styles.primaryFields} data-shipping>{shipping.map(renderCategoryField)}</div>}
      </>}
    </div>
  );

  const extraFields = extra.length > 0 && <details key={data.category} data-attributes data-device={!!device || undefined} className={styles.moreFields}>
    <summary>
      <span>{postingDetailsTitle(data.category)}
        <small aria-live="polite">{phone?.count
          ? `${phone.count} xana avtomatik dolduruldu`
          : detailNames.slice(0, 3).join(", ") + (detailNames.length > 3 ? " və s." : "")}</small>
      </span>
      {!!extraCount && extraCount !== phone?.count && <b>{extraCount}</b>}<ChevronRight size={18} aria-hidden="true"/>
    </summary>
    {!!basic.length && <div className={styles.fields}>{basic.map(renderCategoryField)}</div>}
    {sections.map(({ title, fields }) => {
      const filled = fields.filter(valueForField).length;
      return <details key={title} className={styles.detailGroup}>
        <summary><span>{title}</span>{filled > 0 && <b>{filled}</b>}<ChevronRight size={16} aria-hidden="true"/></summary>
        <div className={styles.fields}>{fields.map(renderCategoryField)}</div>
      </details>;
    })}
  </details>;

  if (ownerChanged) return <div className={styles.page}>
    <section className={styles.panel} role="alert">
      <p>Hesab dəyişdi. Əvvəlki hesabın faylları bu elan üçün istifadə olunmayacaq.</p>
      <Link prefetch={false} href="/account/listings">Elanlarıma qayıt</Link>
    </section>
  </div>;
  if (loadingDraft) return <LoadingSpinner label="Qaralama yoxlanılır"/>;
  return <div className={`${styles.page} ${editor.editor}`} data-listing-editor data-choosing={choosingCategory || undefined} data-short-number-form={shortMobileForm || undefined}><div className="page-shell">
    {error && <div className={styles.editToast}>
      <span role="alert">{error}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setError("")}><X size={18}/></button>
    </div>}
    <div className={choosingCategory ? styles.pickerHeading : editor.heading} inert={mobileViewport && previewOpen}><Link prefetch={false} href={initialListing ? "/account/listings" : "/"} aria-label="Geri qayıt"
      onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (submitting || (dirty.current && (status !== "saved" || videoValue.busy || gallery.rotation.busy) && !window.confirm("Formadan çıxmaq istəyirsiniz? Saxlanmamış məlumatlar itəcək."))) event.preventDefault();
      }}><ArrowLeft size={22}/></Link><h1>{editorTitle}</h1></div>
    {status === "failed" && <p className={styles.error} role="alert">Qaralamanı tam saxlamaq mümkün olmadı. Cihazda boş yeri və brauzerin yaddaş icazəsini yoxlayın.</p>}
    {!savedDraft && !unconfirmed && !submitting && (status === "saved" || status === "saving") &&
      <div className={styles.saveStatus} role="status" data-save-state={status}>
        {status === "saved" && !videoValue.busy && !gallery.rotation.busy
          ? "Qaralama bu cihazda saxlanıldı" : "Qaralama saxlanılır…"}
      </div>}
    {(unconfirmed || savedDraft) && (
      <section ref={recoveryRef} className={styles.recovery} tabIndex={-1} aria-label="Elan qaralaması">
        <strong>{unconfirmed || uncertain ? "Göndəriş təsdiqlənmədi" : "Yarımçıq elanınız var"}</strong>
        {savedDraft && <p>{[savedDraft.data.title || categoryOptions.find(o => o.value === savedDraft.data.category)?.label,
          savedDraft.data.price && savedDraft.data.price + " ₼",
          stored && listingMediaCount(stored.media.photos.length, !!stored.media.clip)].filter(Boolean).join(" · ")}</p>}
        {unconfirmed || uncertain ? <p>Elan qeydə alınmış ola bilər. Təkrar göndərməzdən əvvəl elanlarınızı yoxlayın.</p> :
          <p>Qaralama bu brauzerdə son dəyişiklikdən sonra {guest ? 7 : 30} gün saxlanılır.</p>}
        <div>
          {(unconfirmed || uncertain) && <Link href="/account/listings" target="_blank" rel="noopener noreferrer">Elanlarım</Link>}
          {savedDraft && <button type="button" onClick={() => recoverDraft(true)}>Qaralamaya davam et</button>}
          <button type="button" onClick={() => recoverDraft(false)}>{savedDraft ? initialListing ? "Qaralamanı sil" : "Yeni elan yarat" : "Yoxladım, redaktəyə qayıt"}</button>
        </div>
      </section>
    )}
    {savedDraft ? null : choosingCategory ? <section className={styles.pickerPanel} aria-label="Kateqoriya seçimi">{categoryField}</section> :
    <div className={styles.layout} inert={!ready} aria-busy={!ready}>
      <div className={styles.form} inert={mobileViewport && previewOpen}>
      <form onInvalidCapture={event => {
        let group = (event.target as HTMLElement).closest("details");
        while (group) {
          group.open = true;
          group = group.parentElement?.closest("details") ?? null;
        }
      }} onChangeCapture={event => { if ((event.target as HTMLElement).id !== "listing-category") dirty.current = true; }} ref={editorRef} id="listing-editor-form" className={`${styles.form} ${editor.form}`} onSubmit={submit} inert={submitting || (mobileViewport && previewOpen)}>
        {shortMobileForm ? <>
          <section className={`${styles.panel} ${styles.mobileNumberPanel}`}>
            <h2>Nömrə və qiymət</h2>
            <div className={`${styles.fields} ${styles.mobileNumberFields}`}>
              {numberField}
              {operatorField && renderCategoryField(operatorField)}
              <label data-floating htmlFor="mobile-listing-price"><span>Qiymət, ₼ <em>*</em></span>
                <input id="mobile-listing-price" disabled={!ready} required type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?"
                  placeholder="Məbləğ" value={data.price} onChange={event => {
                    const price = event.currentTarget.value;
                    if (isNumericFilterDraft(price, "decimal")) updateData({ price });
                  }} />
                {priceChange}
              </label>
              {storeField}
              {discountHint}
              {main.map(renderCategoryField)}
              {!fieldsStatus && saleFields}
            </div>
            {fieldsStatus}
          </section>
          {addressSection}
          <section className={`${styles.panel} ${styles.mobileNumberPanel}`}>
            {extra.length > 0 && <details className={styles.mobileListingDetails} data-attributes data-device>
              <summary>Əlavə məlumat <small>{extra.filter(valueForField).length || "İstəyə bağlı"}</small><ChevronRight size={17} aria-hidden="true"/></summary>
              <div className={styles.fields}>{extra.map(renderCategoryField)}</div>
            </details>}
            <details className={styles.mobileListingDetails}>
              <summary>Qeyd <small>{[data.description.trim() || draft.attributeLines?.length].filter(Boolean).length || "İstəyə bağlı"}</small><ChevronRight size={17} aria-hidden="true"/></summary>
              <div className={styles.fields}>
                <ListingDescriptionField label="Qeyd" {...field("description")}/>
                {descriptionPicker}
              </div>
            </details>
            {mediaField}
            <details className={styles.mobileListingDetails}>
              <summary>Kateqoriyanı dəyiş <ChevronRight size={17} aria-hidden="true"/></summary>
              {categoryField}
            </details>
          </section>
        </> : <>
        <section className={styles.panel} aria-label={typeConfig.panelTitle}>{loggedIn && traceStatus}<div className={styles.fields}>
          {categoryField}
          {fieldsStatus ?? (visibleMain.length > 0 &&
            <div className={styles.primaryFields} data-wide={wideFirst || undefined}>
              {visibleMain.map(option => {
                if (combination && option === combination.second) return null;
                if (combination && option === combination.first) {
                  return <CombinedChoice key={data.category} pair={combination} change={changeAnswers}>
                    {renderCategoryField(combination.first)}
                    {renderCategoryField(combination.second)}
                  </CombinedChoice>;
                }
                return renderCategoryField(option);
              })}
            </div>)}
          {!fieldsStatus && saleFields}
          {plateCategory ? <div className={styles.full}>
            <fieldset className={styles.plateFieldset}>
              <legend>Qeydiyyat nişanı <em>*</em></legend>
              <PlateNumberFields plate={plateDraft} onChange={value => { dirty.current = true; setDraft(current => ({ ...current, plateDraft: value })); }} hintId="listing-plate-hint" />
              <p id="listing-plate-hint" className={styles.help}>Tam nömrəni də yapışdıra bilərsiniz. Elanın adı nömrədən yaranır.</p>
            </fieldset>
          </div> : mobileNumberCategory ? numberField : null}
          {!isLost && <label data-floating className={visiblePeriod || storeField ? undefined : styles.full}><span>{priceLabel}, ₼ <em>*</em></span>
            <input required type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?"
            placeholder="Məbləğ, ₼" value={data.price} onChange={event => {
              const price = event.currentTarget.value;
              if (isNumericFilterDraft(price, "decimal")) updateData({ price });
            }}/>{priceChange}
            {initialListing?.salaryNegotiable && isJobCategory(data.category) && <small>Əvvəlki maaş razılaşma yolu ilə idi. Redaktəni saxlamaq üçün məbləğ tələb olunur.</small>}
          </label>}
          {visiblePeriod && renderCategoryField(visiblePeriod)}
          {storeField}
          {discountHint}
          {isLost && <>
            <label data-floating><span>İtmə vaxtı (Bakı vaxtı) <em>*</em></span><input required type="datetime-local" {...field("lostAt")}/></label>
            <label data-floating><span>Təxmini aralığın sonu (istəyə bağlı)</span><input type="datetime-local" {...field("approximateAt")}/></label>
          </>}
        </div>
          {!fieldsStatus && extraFields}
        </section>
        {addressSection}
        <section className={styles.panel} aria-label="Elan mətni və şəkillər">
          <div className={styles.fields}>
          {!generatedCover && <>
            {automaticTitle ? <div className={styles.autoTitle}>
              <div><small>Elanın adı</small><strong>{automaticTitle}</strong></div>
              <button type="button" aria-label="Elanın adını dəyiş" onClick={() => {
                setEditingTitle(true);
                updateData({ title: automaticTitle });
                requestAnimationFrame(() => document.getElementById("listing-title")?.focus());
              }}>Dəyiş</button>
            </div> : <label data-floating className={styles.full}><span>Elanın adı <em>*</em></span>
              <input id="listing-title" required maxLength={100} list={titleOptions.length ? "listing-title-options" : undefined} placeholder={isLost ? "Məsələn, itmiş açar dəsti" : "Elanın adını yazın"}
                value={data.title} onChange={event => { setEditingTitle(true); updateData({ title: event.target.value }); }}/>
            </label>}
            {!!titleOptions.length && <datalist id="listing-title-options">
              {titleOptions.map(name => <option key={name} value={name}/>)}
            </datalist>}
            {suggestion && !data.title.trim() && <button type="button" className={styles.suggestion}
              onClick={() => { dirty.current = true; updateData({ title: suggestion }); }}>Ad kimi istifadə et · {suggestion}</button>}
          </>}
          <ListingDescriptionField label={typeConfig.descriptionLabel} required {...field("description")}/>
          {descriptionPicker}
          {mediaField}
        </div>
          {isLost && <div className={styles.reward}>
            <Gift className={styles.rewardIcon} size={44}/>
            <div className={styles.rewardBody}><div className={styles.rewardHeading}><strong>Tapan şəxsə mükafat verilir</strong><button type="button" role="switch" aria-checked={rewardEnabled} aria-label="Tapan şəxsə mükafat verilir" className={`${styles.switch} ${rewardEnabled ? styles.switchOn : ""}`} onClick={() => { dirty.current = true; setDraft(current => ({ ...current, rewardEnabled: !current.rewardEnabled })); }}><span/></button></div>
              <p>Mükafat təklif edirsinizsə, məbləği daxil edin.</p>
              {rewardEnabled && <label data-floating><span>Mükafat məbləği (AZN) <em>*</em></span><input type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" required
                placeholder="Məsələn, 300" value={data.reward} onChange={event => {
                  const reward = event.currentTarget.value;
                  if (isNumericFilterDraft(reward, "decimal")) updateData({ reward });
                }}/></label>}
            </div>
          </div>}
        </section>
        {plateCategory ? <section className={styles.panel}>
          <h2>Nömrənin görünüşü</h2>
          <div className={styles.plateLayouts}><PlateLayoutControl layout={plateLayout} onChange={value => { dirty.current = true; setDraft(current => ({ ...current, plateLayout: value })); }} /></div>
          <div className={styles.plateCover}>{validPlate ? <PlatePreview plate={validPlate} layout={plateLayout} /> : <p>Nömrəni daxil etdikdə burada görünəcək.</p>}</div>
        </section> : mobileNumberCategory ? <section className={styles.panel}>
          <h2>Nömrənin üz qabığı</h2>
          <div className={styles.plateCover}>{mobileNumber ? <MobileNumberPreview number={mobileNumber} /> : <p>Nömrəni daxil etdikdə burada görünəcək.</p>}</div>
        </section> : null}
        </>}
        {!initialListing && <section className={styles.panel + " " + styles.extras} aria-label="Əlavə imkanlar">
          <details>
            <summary>Elanı önə çıxar <small>{draft.promotion ? choiceLabel(draft.promotion) : "İstəyə bağlı"}</small><ChevronRight size={17}/></summary>
            <PromotionPicker catalog={promotionCatalog} value={selectedServices(draft.promotion)} days={draft.promotionDays ?? 1} businessName={business?.title} info={businessInfo} onChange={(promotion, promotionDays) => {
              dirty.current = true;
              setDraft(current => ({ ...current, promotion: promotion.length ? promotion : undefined, promotionDays }));
            }}/>
          </details>
        </section>}
        {!guest && <section className={styles.panel}>
          <h2>Əlaqə məlumatları</h2>
          {contactSummary}
          {shortMobileForm && loggedIn && traceStatus}
          {publishControls}
        </section>}
      </form>
      {guest && !showAccess && <ListingTerms/>}
      {guest && (showAccess ? <ListingGuestAccess onVisibility={setAccessVisible} onVerifying={rememberVerifying}
        onResumeListing={() => setNotice("Şifrə yeniləndi. Hesabınıza daxil oldunuz. Elanı yoxlayıb yerləşdirə bilərsiniz.")}/> :
        <button type="button" className={styles.continueButton} onClick={showAccount} disabled={publishDisabled}>
          Əlaqə məlumatlarına keç <ArrowRight size={18}/>
        </button>)}
      </div>
      <div className={editor.actions} data-publish-actions inert={previewOpen}>
        {mobileViewport && loggedIn && !initialListing && <ListingTerms/>}
        <button ref={previewTrigger} type="button" aria-label="Elanın önbaxışını aç" aria-expanded={previewOpen} aria-controls="listing-mobile-preview" onClick={() => { editorScroll.current = window.scrollY; setPreviewOpen(true); }}><Eye size={19}/>Önbaxış</button>
        <button type={!loggedIn ? "button" : "submit"} form="listing-editor-form"
          onClick={!loggedIn ? () => {
            if (accessVisible) editorRef.current?.scrollIntoView({ block: "start" });
            else showAccount();
          } : undefined} disabled={publishDisabled}>
          {guest && accessVisible ? <><ArrowLeft size={19}/>Elana qayıt</> : <>{publishText}<ArrowRight size={19}/></>}
        </button>
      </div>
      <aside ref={previewRef} id="listing-mobile-preview" className={`${styles.preview} ${previewOpen ? styles.previewOpen : ""}`} role={mobileViewport ? "dialog" : undefined} aria-modal={mobileViewport && previewOpen ? true : undefined} aria-label="Elanın önbaxışı" inert={mobileViewport && !previewOpen}><header className={styles.mobilePreviewHeader}><button ref={previewBack} type="button" onClick={closePreview} aria-label="Redaktəyə qayıt"><ArrowLeft size={20}/></button><strong>Elanınız belə görünəcək</strong></header>
        <PublicPreview>
          <ProductDetail previewLayout={mobileViewport ? "mobile" : "desktop"} related={[]} listing={listingPreview(values, {
            photos, categoryLabel, cityLabel,
            stations: stations.data, videoValue, contactPhone, ownerLogo, accountName, selectedStore,
            salaryNegotiable: initialListing?.salaryNegotiable,
          })}/>
        </PublicPreview>
      <footer className={styles.mobilePreviewFooter}>
        {previewOpen && loggedIn && !initialListing && <ListingTerms/>}
        <button type="button" onClick={closePreview}>Redaktəyə qayıt</button><button type="button" disabled={publishDisabled} onClick={() => { if (!loggedIn) { closePreview(); requestAnimationFrame(showAccount); } else publishPreview(); }}>{publishText}<ArrowRight size={17}/></button></footer></aside>
    </div>}
  </div></div>;
}
