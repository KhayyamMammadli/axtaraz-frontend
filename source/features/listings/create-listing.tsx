"use client";

import dynamic from "next/dynamic";
import { PublicPreview } from "@/components/public-preview";
import { ProductDetail } from "./product-detail";
import { editorDefaults, editorProblem } from "./listing-editor-fields";
import { isJobCategory } from "@/features/search/price-range";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { usePlaces } from "./use-places";
import { CityMetroFields } from "./city-metro-fields";
import { propertyLocationEditor } from "./property-location-editor";
import { PropertyLocationFields } from "./property-location-fields";
import { PlateNumberFields } from "./plate-number-fields";
import { PlatePreview } from "./plate-preview";
import { PlateLayoutControl } from "./plate-viewer";
import { MobileNumberFields } from "./mobile-number-fields";
import { MobileNumberPreview } from "./mobile-number-preview";
import { MOBILE_OPERATOR_FIELD } from "./mobile-numbers";
import { AddressPicker } from "./address-picker";
import { ListingPhotoEditor } from "./listing-photo-editor";
import { CustomSelect } from "@/components/custom-select";
import type { EditableListing, ListingFieldOption } from "./edit-api";
import { AD_TYPES, type AdType } from "./ad-types";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { VideoField, emptyVideoValue, type VideoValue } from "@/features/uploads/video-field";
import { useSession } from "@/features/auth/session";
import { isNumericFilterDraft, normalizeFilterNumber } from "@/features/search/filter-number";
import { listingContact } from "./listing-contact";
import { validLostInterval, draftStorage, listingResult } from "./listing-submission";
import { ArrowLeft, ArrowRight, MapPin, Video, Eye, ChevronRight, Gift, X } from "lucide-react";
import Link from "next/link";
import { listingEditorValues, listingPayload, listingPreview } from "./listing-editor-draft";
// Load shared editor styles before the category field imports the listing-specific styles.
import editor from "@/components/editor-layout.module.css";
import styles from "./create-listing.module.css";
import { ListingCategoryPicker } from "./listing-category-picker";
import { ListingCategoryField } from "./listing-category-field";
import { useListingDraft } from "./use-listing-draft";
import { useListingPhotos } from "./use-listing-photos";

const DescriptionPicker = dynamic(() => import("./description-picker").then(module => module.DescriptionPicker));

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
  const submitLock = useRef(false);
  const activeOwner = useRef<number | undefined>(undefined);
  const [ownerChanged, setOwnerChanged] = useState(false);
  const { customer } = useSession();
  const loggedIn = Boolean(customer);
  const customerId = customer?.id;
  useEffect(() => {
    if (activeOwner.current !== undefined && activeOwner.current !== customerId) {
      // An account change invalidates files and private edit data as well as field values.
      setOwnerChanged(true);
    }
    activeOwner.current = customerId;
  }, [customerId]);
  useEffect(() => () => { activeOwner.current = undefined; }, []);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { draft, setDraft, dirty, requestId, draftKey, savedDraft, unconfirmed, setUnconfirmed,
    recoveryRef, recoverDraft, openLogin } = useListingDraft({
    variant, initialCategory, initialListing, initialFieldOptions, resume, customerId, ownerChanged,
    submitting, submitLock, setNotice,
  });
  const { data, fieldValues, coordinates, subway, rewardEnabled, plateDraft, plateLayout, mobileNumberDraft } = draft;
  const gallery = useListingPhotos(initialListing, submitting, setError, setNotice, () => { dirty.current = true; });
  const { photos, inputRef, uploadPhotos } = gallery;
  const [mobileViewport, setMobileViewport] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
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
  const [videoValue, setVideoValue] = useState<VideoValue>(() => initialListing?.video
    ? { video: initialListing.video, autoplay: Boolean(initialListing.video.autoplay), removed: false, busy: false }
    : emptyVideoValue);
  const [categoryFields, setFieldOptions] = useState(initialFieldOptions);
  const values = listingEditorValues(draft, variant, categoryFields);
  const { typeConfig, isLost, priceLabel, plateCategory, mobileNumberCategory, shortMobileForm,
    generatedCover, validPlate, mobileNumber, fieldOptions, periodField, selectedIndex,
    operatorField, editorFieldOptions, requiredMobileOptions, optionalMobileOptions, valueForField } = values;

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
    if (!customer) return;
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
  const categoryOptions = data.category && initialListing && !categories.options.some(option => option.value === data.category) && String(initialListing.categoryId) === data.category
    ? [...categories.options, { value: data.category, label: `Kateqoriya №${data.category}` }]
    : categories.options;
  const stations = usePlaces("subways/1", data.city === "1" && Boolean(subway));
  const categoryLabel = categoryOptions.find(option => option.value === data.category)?.label || "";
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
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitLock.current || savedDraft || unconfirmed) return;
    setNotice("");
    if (!loggedIn) {
      openLogin();
      return;
    }
    if (!traceId) { setError("Yükləmə sessiyasının hazırlanmasını gözləyin."); return; }
    if (plateCategory && !validPlate) { setError("Qeydiyyat nişanını tam daxil edin."); return; }
    if (mobileNumberCategory && !mobileNumber) { setError("Mobil nömrənin prefiksini və son 7 rəqəmini daxil edin."); return; }
    // The existing product contract requires a numeric price even for lost items.
    const normalizedPrice = isLost ? String(initialListing?.price ?? 0) : normalizeFilterNumber(data.price, "decimal");
    const reward = normalizeFilterNumber(data.reward, "decimal");
    if (normalizedPrice === undefined) { setError(isJobCategory(data.category) ? "Maaşı rəqəmlə daxil edin." : "Qiyməti rəqəmlə daxil edin."); return; }
    if (!generatedCover && !photos.length) { setError("Minimum 1 şəkil əlavə edin."); inputRef.current?.focus(); return; }
    if (videoValue.busy) { setError("Video hələ yüklənir və ya emal olunur. Hazır olanda elanı göndərin."); return; }

    if (!categoryOptions.some(option => option.value === data.category) || !cities.options.some(option => option.value === data.city)) { setError("Kateqoriya və şəhər seçin."); return; }
    if (isLost && !validLostInterval(data.lostAt, data.approximateAt)) { setError("İtmə vaxtı Bakı vaxtı ilə gələcəkdə ola bilməz. Aralığın sonu başlanğıcdan əvvəl olmamalıdır."); return; }
    if (isLost && rewardEnabled && !(Number(reward) > 0)) { setError("Mükafat məbləğini daxil edin."); return; }
    if (fieldsLoading || fieldError) { setError(fieldError || "Kateqoriya xüsusiyyətləri yüklənir, bir az gözləyin."); return; }
    const validation = editorProblem(data.category, fieldOptions, fieldValues);
    if (validation) { setError(validation); return; }
    const missing = fieldOptions.filter(option => option.required && !valueForField(option));
    if (missing.length) {
      setError(`Doldurulmalı sahələr: ${missing.map(option => option.title).join(", ")}`);
      document.getElementById(`listing-field-${missing[0].id}`)?.focus();
      return;
    }

    requestId.current ??= crypto.randomUUID();
    const author = customerId;
    function checkAuthor() {
      if (!author || activeOwner.current !== author) throw new Error("Hesab dəyişib. Elanı yenidən açın.");
    }
    submitLock.current = true; setSubmitting(true); setError("");
    let completed = false;
    let awaitingConfirmation = false;
    draftStorage(draftKey, { requestId: requestId.current, ...draft });
    const slowRequest = window.setTimeout(() => {
      setNotice("Göndəriş davam edir. Təkrar göndərməyə ehtiyac yoxdur.");
    }, 8000);
    try {
      const images = await uploadPhotos(traceId, values, checkAuthor);
      setNotice(initialListing ? "Dəyişikliklər saxlanılır…" : "Elan göndərilir…");
      checkAuthor();
      awaitingConfirmation = true;
      const response = await fetch(initialListing ? `/api/my/ads/${initialListing.id}` : "/api/my/ads", {
        method: initialListing ? "PUT" : "POST",
        signal: AbortSignal.timeout(60_000),
        headers: { "Content-Type": "application/json", "Idempotency-Key": requestId.current },
        body: JSON.stringify(listingPayload(values, {
          initialListing, images, traceId, normalizedPrice, reward, videoValue,
        })),
      });
      const result = await listingResult(response);
      checkAuthor();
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
      draftStorage(draftKey, null);
      router.replace(initialListing ? "/account/listings?updated=1" : "/account/listings?created=1");
      router.refresh();
    } catch (error) {
      if (activeOwner.current !== author) return;
      if (awaitingConfirmation) setUnconfirmed(true);
      else setError(error instanceof Error ? error.message : initialListing ? "Elan yenilənmədi." : "Elan yaradılmadı.");
    } finally {
      window.clearTimeout(slowRequest);
      if (!completed) {
        submitLock.current = false;
        setSubmitting(false);
        setNotice("");
      }
    }
  }
  const choosingCategory = !initialListing && !data.category;
  const categoryField = <div className={styles.full}><label htmlFor="listing-category" className="sr-only">Kateqoriya seçimi <em>*</em></label><ListingCategoryPicker value={data.category} onChange={value => {
    if (value === data.category) return;
    const titles = fieldOptions.filter(option => valueForField(option)).map(option => option.title);
    if (titles.length && !window.confirm(`Yeni kateqoriyada yalnız uyğun xüsusiyyətlər göstəriləcək. Geri qayıtsanız, seçimləriniz bərpa ediləcək: ${titles.join(", ")}. Davam edirsiniz?`)) return;
    dirty.current = true;
    updateData({ category: value });
    if (choosingCategory) window.scrollTo({ top: 0, behavior: "instant" });
    // IDs are shared between categories. Only currently visible fields are submitted.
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
  const cityLabel = cities.options.find(city => city.value === data.city)?.label ?? "";
  const placement = propertyLocationEditor(draft, fieldOptions, cityLabel);
  const addressLocation = placement?.field ? undefined : placement;
  const descriptionPicker = data.category && !fieldsLoading && !fieldError && (!isLost || ["48", "116"].includes(data.category))
    ? <DescriptionPicker key={data.category} category={data.category} values={fieldValues}
        variant={variant} nativeIds={fieldOptions.map(option => option.id)}
        description={data.description} onChange={description => { dirty.current = true; updateData({ description }); }}/>
    : null;
  const cityFields = {
    idPrefix: "listing", cities, city: data.city, metro: subway, cityRequired: true,
    onCityChange: (value: string) => {
      setDraft(current => {
        const next = placement ? placement.write(current, placement.street) : current;
        return { ...next, data: { ...next.data, city: value }, subway: "" };
      });
    },
    onMetroChange: (subway: string) => setDraft(current => ({ ...current, subway })),
  };
  const storeField = storeOptions.length > 1 || storesError || storesLoading ? <div><label htmlFor="listing-store">Biznes</label><CustomSelect id="listing-store" name="store" label="Biznes" value={data.store} onChange={value => updateData({ store: value })} disabled={storesLoading} options={storeOptions}/>{storesError && <p role="alert">{storesError} <button type="button" onClick={() => setStoresAttempt(value => value + 1)}>Yenidən cəhd et</button></p>}</div> : null;
  const videoField = !loggedIn ? (
    <button type="button" className={styles.guestVideo} onClick={openLogin}>Video əlavə etmək üçün daxil olun</button>
  ) : <VideoField value={videoValue} onChange={setVideoValue} disabled={submitting} listingId={initialListing?.id} savedVideoId={initialListing?.video?.id} premium={initialListing?.level === "premium"}/>;
  const addressField = <AddressPicker address={addressLocation?.street ?? data.address} coordinates={coordinates} required={false} onChange={(street, point) => {
    const address = addressLocation?.withStreet(street) ?? street;
    setDraft(current => ({ ...current, data: { ...current.data, address }, coordinates: point }));
  }}/>;
  const fieldsStatus = fieldsLoading ? <LoadingSpinner label="Xüsusiyyətlər yüklənir"/>
    : fieldError ? <p role="alert">{fieldError} <button type="button" onClick={() => { setFieldError(""); setFieldAttempt(current => current + 1); }}>Yenidən cəhd et</button></p> : null;
  const traceStatus = !traceId && (traceError
    ? <p role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p>
    : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>);
  const publishLabel = initialListing ? "Dəyişiklikləri saxla" : "Elanı yerləşdir";
  const publishDisabled = submitting || !!savedDraft || unconfirmed || videoValue.busy || (loggedIn && !traceId);
  const publishText = submitting ? "Göndərilir…" : videoValue.busy ? "Video hazırlanır…"
    : !loggedIn ? "Daxil ol" : publishLabel;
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
  const publishControls = <>
    {notice && <p className={styles.info} role="status">{notice}</p>}
    <button className={styles.submit} type={loggedIn ? "submit" : "button"} onClick={loggedIn ? undefined : openLogin}
      disabled={publishDisabled} aria-busy={submitting}>{publishText} <ArrowRight size={21}/></button>
  </>;

  function renderCategoryField(option: ListingFieldOption) {
    if (placement?.field === option) {
      const hasPlace = Object.values(placement.selected).some(Boolean);
      const required = option.required && !hasPlace;
      const id = "listing-field-" + option.id;
      return <label key={option.id} htmlFor={id}>Yerləşmə yeri {required ? <em>*</em> : <small>(istəyə bağlı)</small>}
        <input id={id} required={required} maxLength={placement.streetLimit} placeholder="Küçə, bina və ya ərazi" value={placement.street}
          onChange={event => {
            const text = placement.withStreet(event.target.value);
            setDraft(current => placement.write(current, text));
          }} />
      </label>;
    }
    return <ListingCategoryField key={option.id} option={option} values={values}
      onScheduleChange={() => { dirty.current = true; }}
      onChange={value => setDraft(current => ({
        ...current, fieldValues: { ...current.fieldValues, [option.id]: value },
      }))} />;
  }

  if (ownerChanged) return <div className={styles.page}>
    <section className={styles.panel} role="alert">
      <p>Hesab dəyişdi. Əvvəlki hesabın faylları bu elan üçün istifadə olunmayacaq.</p>
      <Link href="/account/listings">Elanlarıma qayıt</Link>
    </section>
  </div>;
  return <div className={`${styles.page} ${editor.editor}`} data-listing-editor data-choosing={choosingCategory || undefined} data-short-number-form={shortMobileForm || undefined}><div className="page-shell">
    {error && <div className={styles.editToast}>
      <span role="alert">{error}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setError("")}><X size={18}/></button>
    </div>}
    <div className={choosingCategory ? styles.pickerHeading : editor.heading} inert={mobileViewport && previewOpen}><Link href={initialListing ? "/account/listings" : "/"} aria-label="Geri qayıt"
      onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (submitting || (dirty.current && !window.confirm("Formadan çıxmaq istəyirsiniz? Saxlanmamış məlumatlar itəcək."))) event.preventDefault();
      }}><ArrowLeft size={22}/></Link><h1>{editorTitle}</h1></div>
    {(unconfirmed || savedDraft) && (
      <section ref={recoveryRef} className={styles.recovery} tabIndex={-1} aria-label="Elan qaralaması">
        <strong>{unconfirmed ? "Göndəriş təsdiqlənmədi" : savedDraft?.offline ? "Şəbəkə kəsiləndə qaralama saxlanılıb" : "Əvvəlki göndərişdən qaralama qalıb"}</strong>
        {!savedDraft?.offline && <p>Elan qeydə alınmış ola bilər. Təkrar göndərməzdən əvvəl elanlarınızı yoxlayın.</p>}
        <div>
          <Link href="/account/listings" target="_blank" rel="noopener noreferrer">Elanlarım</Link>
          {savedDraft && <button type="button" onClick={() => recoverDraft(true)}>Qaralamanı bərpa et</button>}
          <button type="button" onClick={() => recoverDraft(false)}>{savedDraft ? "Qaralamanı sil" : "Yoxladım, redaktəyə qayıt"}</button>
        </div>
      </section>
    )}
    {choosingCategory ? <section className={styles.pickerPanel} aria-label="Kateqoriya seçimi">{categoryField}</section> :
    <div className={styles.layout}>
      <form onChangeCapture={event => { if ((event.target as HTMLElement).id !== "listing-category") dirty.current = true; }} ref={editorRef} id="listing-editor-form" className={`${styles.form} ${editor.form}`} onSubmit={submit} inert={submitting || (mobileViewport && previewOpen)}>
        {shortMobileForm ? <>
          <section className={`${styles.panel} ${styles.mobileNumberPanel}`}>
            <h2>Nömrə və qiymət</h2>
            <div className={`${styles.fields} ${styles.mobileNumberFields}`}>
              {numberField}
              {operatorField && renderCategoryField(operatorField)}
              <label className={styles.mobileListingPrice} htmlFor="mobile-listing-price">Qiymət, ₼ <em>*</em>
                <input id="mobile-listing-price" required type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?"
                  placeholder="Məbləğ" value={data.price} onChange={event => {
                    const price = event.currentTarget.value;
                    if (isNumericFilterDraft(price, "decimal")) updateData({ price });
                  }} />
                {priceChange}
              </label>
              <CityMetroFields {...cityFields} className={styles.full} showMetro={false} />
              {requiredMobileOptions.filter(option => option.id !== MOBILE_OPERATOR_FIELD).map(renderCategoryField)}
            </div>
            {fieldsStatus}
          </section>
          <section className={`${styles.panel} ${styles.mobileNumberPanel}`}>
            <details className={styles.mobileListingDetails}>
              <summary>Əlavə məlumat <small>{optionalMobileOptions.filter(valueForField).length + [data.description.trim(), data.address.trim(), subway, videoValue.video, business].filter(Boolean).length || "İstəyə bağlı"}</small><ChevronRight size={17} aria-hidden="true"/></summary>
              <div className={styles.fields}>
                <label className={styles.full}>Qeyd
                  <textarea maxLength={200} placeholder="Nömrə haqqında əlavə məlumat" {...field("description")}/>
                </label>
                {descriptionPicker}
                {optionalMobileOptions.map(renderCategoryField)}
                {storeField}
                <CityMetroFields {...cityFields} showCity={false} />
                <div className={styles.full}>{addressField}</div>
                <div className={styles.full}>{videoField}</div>
              </div>
            </details>
            <details className={styles.mobileListingDetails}>
              <summary>Kateqoriyanı dəyiş <ChevronRight size={17} aria-hidden="true"/></summary>
              {categoryField}
            </details>
          </section>
          <section className={`${styles.panel} ${styles.mobileNumberPanel}`}>
            <h2>Əlaqə məlumatları</h2>
            {contactSummary}
            {loggedIn && traceStatus}
            {publishControls}
          </section>
        </> : <>
        <section className={styles.panel} aria-label={typeConfig.panelTitle}>{loggedIn && traceStatus}<div className={`${styles.fields} ${styles.essentials}`}>
          {categoryField}
          {!generatedCover && <ListingPhotoEditor gallery={gallery} />}
          {plateCategory ? <div className={styles.full}>
            <fieldset className={styles.plateFieldset}>
              <legend>Qeydiyyat nişanı <em>*</em></legend>
              <PlateNumberFields plate={plateDraft} onChange={value => { dirty.current = true; setDraft(current => ({ ...current, plateDraft: value })); }} hintId="listing-plate-hint" />
              <p id="listing-plate-hint" className={styles.help}>Tam nömrəni də yapışdıra bilərsiniz. Elanın adı nömrədən yaranır.</p>
            </fieldset>
          </div> : mobileNumberCategory ? numberField : <label className={styles.full}>Elanın adı <em>*</em><input required maxLength={100} placeholder={isLost ? "Məsələn, itmiş açar dəsti" : "Elanın adını yazın"} {...field("title")}/></label>}
          {!isLost && <label className={styles.price}>{priceLabel} <em>*</em><input required type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?"
            placeholder="Məbləğ, ₼" value={data.price} onChange={event => {
              const price = event.currentTarget.value;
              if (isNumericFilterDraft(price, "decimal")) updateData({ price });
            }}/>{priceChange}
            {initialListing?.salaryNegotiable && isJobCategory(data.category) && <small>Əvvəlki maaş razılaşma yolu ilə idi. Redaktəni saxlamaq üçün məbləğ tələb olunur.</small>}
          </label>}
          {periodField && renderCategoryField(periodField)}
          <CityMetroFields {...cityFields} className={styles.location} />
          {placement && !fieldsLoading && !fieldError && <PropertyLocationFields location={placement} onChange={text => {
            const limit = placement.field?.max;
            if (limit && limit > 0 && text.length > limit) {
              setError("Yerləşmə yeri üçün mətn çox uzundur. Küçə və bina məlumatlarını qısaldın.");
              return;
            }
            dirty.current = true;
            setDraft(current => placement.write(current, text));
          }} />}
          {storeField}
          {isLost && <>
            <label>İtmə vaxtı (Bakı vaxtı) <em>*</em><input required type="datetime-local" {...field("lostAt")}/></label>
            <label>Təxmini aralığın sonu (istəyə bağlı)<input type="datetime-local" {...field("approximateAt")}/></label>
          </>}
          <label className={styles.full}>{typeConfig.descriptionLabel} <em>*</em><div className={styles.textarea}><textarea required maxLength={200} placeholder="Ətraflı məlumat əlavə edin" {...field("description")}/><span>{data.description.length}/200</span></div></label>
          {descriptionPicker}
        </div>
          {isLost && <div className={styles.reward}>
            <Gift className={styles.rewardIcon} size={44}/>
            <div className={styles.rewardBody}><div className={styles.rewardHeading}><strong>Tapan şəxsə mükafat verilir</strong><button type="button" role="switch" aria-checked={rewardEnabled} aria-label="Tapan şəxsə mükafat verilir" className={`${styles.switch} ${rewardEnabled ? styles.switchOn : ""}`} onClick={() => { dirty.current = true; setDraft(current => ({ ...current, rewardEnabled: !current.rewardEnabled })); }}><span/></button></div>
              <p>Mükafat təklif edirsinizsə, məbləği daxil edin.</p>
              {rewardEnabled && <label>Mükafat məbləği (AZN) <em>*</em><input type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" required
                placeholder="Məsələn, 300" value={data.reward} onChange={event => {
                  const reward = event.currentTarget.value;
                  if (isNumericFilterDraft(reward, "decimal")) updateData({ reward });
                }}/></label>}
            </div>
          </div>}
        </section>
        {data.category && (fieldsLoading || fieldError || editorFieldOptions.length > 0) && <section className={styles.panel}><h2>Xüsusiyyətlər</h2>
          {fieldsStatus ?? <div className={styles.fields}>{editorFieldOptions.map(renderCategoryField)}</div>}
        </section>}
        {plateCategory ? <section className={styles.panel}>
          <h2>Nömrənin görünüşü</h2>
          <div className={styles.plateLayouts}><PlateLayoutControl layout={plateLayout} onChange={value => { dirty.current = true; setDraft(current => ({ ...current, plateLayout: value })); }} /></div>
          <div className={styles.plateCover}>{validPlate ? <PlatePreview plate={validPlate} layout={plateLayout} /> : <p>Nömrəni daxil etdikdə burada görünəcək.</p>}</div>
        </section> : mobileNumberCategory ? <section className={styles.panel}>
          <h2>Nömrənin üz qabığı</h2>
          <div className={styles.plateCover}>{mobileNumber ? <MobileNumberPreview number={mobileNumber} /> : <p>Nömrəni daxil etdikdə burada görünəcək.</p>}</div>
        </section> : null}
        <section className={`${styles.panel} ${styles.extras}`} aria-label="Əlavə məlumatlar">
          <details open={!!initialListing?.video}>
            <summary><Video size={19}/> Video <ChevronRight size={17}/></summary>
            {videoField}
          </details>
          <details open={!!initialListing?.address}>
            <summary><MapPin size={19}/> Ünvan və xəritə <ChevronRight size={17}/></summary>
            {addressField}
          </details>
        </section>
        <section className={styles.panel}>
          <h2>Əlaqə məlumatları</h2>
          {contactSummary}
          {publishControls}
        </section>
        </>}
      </form>
      <div className={editor.actions} inert={previewOpen}>
        <button ref={previewTrigger} type="button" aria-label="Elanın önbaxışını aç" aria-expanded={previewOpen} aria-controls="listing-mobile-preview" onClick={() => { editorScroll.current = window.scrollY; setPreviewOpen(true); }}><Eye size={19}/>Önbaxış</button>
        <button type={!loggedIn ? "button" : "submit"} form="listing-editor-form"
          onClick={!loggedIn ? openLogin : undefined} disabled={publishDisabled}>
          {publishText}<ArrowRight size={19}/>
        </button>
      </div>
      <aside ref={previewRef} id="listing-mobile-preview" className={`${styles.preview} ${previewOpen ? styles.previewOpen : ""}`} role={mobileViewport ? "dialog" : undefined} aria-modal={mobileViewport && previewOpen ? true : undefined} aria-label="Elanın önbaxışı" inert={mobileViewport && !previewOpen}><header className={styles.mobilePreviewHeader}><button ref={previewBack} type="button" onClick={closePreview} aria-label="Redaktəyə qayıt"><ArrowLeft size={20}/></button><strong>Elanınız belə görünəcək</strong></header>
        <PublicPreview>
          <ProductDetail draft related={[]} listing={listingPreview(values, {
            photos, categoryLabel, cityLabel,
            stations: stations.data, videoValue, contactPhone, ownerLogo, accountName, selectedStore,
            salaryNegotiable: initialListing?.salaryNegotiable,
          })}/>
        </PublicPreview>
      <footer className={styles.mobilePreviewFooter}><button type="button" onClick={closePreview}>Redaktəyə qayıt</button><button type="button" disabled={publishDisabled} onClick={() => { if (!loggedIn) { closePreview(); openLogin(); } else publishPreview(); }}>{publishText}<ArrowRight size={17}/></button></footer></aside>
    </div>}
  </div></div>;
}
