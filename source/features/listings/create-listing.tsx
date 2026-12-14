"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { APARTMENTS_CATEGORY, APARTMENT_RENT_OPTION, APARTMENT_TRANSACTION_FIELD, RENT_PERIOD_FIELD, RENT_PERIODS } from "@/features/search/property-filter-fields";
import { CityMetroFields } from "./city-metro-fields";
import { PlateNumberFields } from "./plate-number-fields";
import { PlatePreview } from "./plate-preview";
import { createPlateCover } from "./plate-cover";
import { emptyPlate, parsePastedPlate, plateFromListing, plateLayoutLabels, plateNumberText, REGISTRATION_PLATES_CATEGORY, type PlateLayout } from "./registration-plates";
import { MobileNumberFields } from "./mobile-number-fields";
import { MobileNumberPreview } from "./mobile-number-preview";
import { createMobileNumberCover } from "./mobile-number-cover";
import { emptyMobileNumber, mobileNumberFromListing, mobileNumberText, MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY, MOBILE_OPERATOR_FIELD, validMobileNumber } from "./mobile-numbers";
import { AddressPicker, type Coordinates } from "./address-picker";
import { uploadImage } from "@/features/uploads/upload-image";
import { ReorderButtons, useDragReorder } from "@/features/uploads/use-drag-reorder";
import { CustomSelect } from "@/components/custom-select";
import type { EditableListing, ListingField, ListingFieldOption } from "./edit-api";
import { AD_TYPES, AD_TYPE_CONFIG, type AdType } from "./ad-types";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { VideoField, emptyVideoValue, type VideoValue } from "@/features/uploads/video-field";
import { useSession } from "@/features/auth/session";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { isNumericFilterDraft, normalizeFilterNumber } from "@/features/search/filter-number";
import { ArrowLeft, ArrowRight, UploadCloud, ImageIcon, Info, Trash2, Plus, Eye, EyeOff, MapPin, ShieldCheck, Phone, CircleCheck, MoreHorizontal, ChevronRight, Gift, X } from "lucide-react";
import styles from "./create-listing.module.css";
const days = ["Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar"];
type Photo = { id: string; url: string; name: string; file?: File; uploadedName?: string; existingName?: string };
/** A stable default: a new [] on every render would restart the loading of the category inputs */
const NO_FIELD_OPTIONS: ListingFieldOption[] = [];
const rentalPeriodOptions = Object.values<string>(RENT_PERIODS).map(value => ({ value, label: value }));
export function CreateListing({ variant = AD_TYPES.OFFER, initialListing, initialCategory, initialFieldOptions = NO_FIELD_OPTIONS }: {
  variant?: AdType;
  initialListing?: EditableListing;
  initialCategory?: string;
  initialFieldOptions?: ListingFieldOption[];
}) {
  const router = useRouter();
  const categories = useBusinessOptions("product-categories");
  const cities = useBusinessOptions("cities");
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const copiedPhotos = useRef<{ traceId: string; names: Set<string> } | null>(null);
  const uploadedGeneratedCover = useRef<{ key: string; name: string } | null>(null);
  const { customer } = useSession();
  const loggedIn = Boolean(initialListing || customer);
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
      if (event.key === "Escape") { setPreviewOpen(false); previewTrigger.current?.focus({ preventScroll: true }); }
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
  function closePreview() { setPreviewOpen(false); window.scrollTo(0, editorScroll.current); previewTrigger.current?.focus({ preventScroll: true }); }
  function publishPreview() {
    closePreview();
    requestAnimationFrame(() => editorRef.current?.requestSubmit());
  }
  const typeConfig = AD_TYPE_CONFIG[variant];
  const isLost = typeConfig.lostFields;
  const [rewardEnabled, setRewardEnabled] = useState(initialListing?.rewardEnabled ?? false);
  const priceLabel = typeConfig.priceLabel;
  const [data, setData] = useState({
    category: initialListing ? String(initialListing.categoryId) : initialCategory ?? "",
    title: initialListing?.title ?? "",
    price: initialListing?.price != null ? String(initialListing.price) : "",
    city: initialListing ? String(initialListing.cityId) : "",
    description: initialListing?.description ?? "",
    address: initialListing?.address ?? "",
    first: "", last: "", email: "", phone: initialListing?.phone?.replace(/^\+?994/, "0") ?? "", password: "", confirm: "",
    store: initialListing ? (initialListing.ownershipId ? String(initialListing.ownershipId) : "personal") : "",
    lostAt: initialListing?.lostAt ?? "", approximateAt: initialListing?.estimatedAt ?? "", reward: initialListing?.rewardAmount ?? "",
  });
  const plateCategory = data.category === REGISTRATION_PLATES_CATEGORY;
  const mobileNumberCategory = data.category === MOBILE_NUMBERS_CATEGORY;
  const shortMobileForm = mobileNumberCategory && variant === AD_TYPES.OFFER;
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace(!shortMobileForm || loggedIn);
  const generatedCover = plateCategory || mobileNumberCategory;
  const [plateDraft, setPlateDraft] = useState(() =>
    initialListing && String(initialListing.categoryId) === REGISTRATION_PLATES_CATEGORY ? plateFromListing(initialListing) ?? emptyPlate : emptyPlate);
  const [plateLayout, setPlateLayout] = useState<PlateLayout>("long");
  const validPlate = plateCategory ? parsePastedPlate(plateNumberText(plateDraft), false) : null;
  const [mobileNumberDraft, setMobileNumberDraft] = useState(() =>
    initialListing && String(initialListing.categoryId) === MOBILE_NUMBERS_CATEGORY
      ? mobileNumberFromListing(initialListing.title, initialListing.fields.find(field => field.field_id === MOBILE_NUMBER_FIELD)?.value) ?? emptyMobileNumber
      : emptyMobileNumber);
  const mobileNumber = mobileNumberCategory && validMobileNumber(mobileNumberDraft) ? mobileNumberDraft : undefined;
  const generatedNumberText = validPlate ? plateNumberText(validPlate) : mobileNumber ? mobileNumberText(mobileNumber) : "";
  const [coordinates, setCoordinates] = useState<Coordinates | null>(initialListing?.coordinates ?? null);
  // Video: uploaded in parts with a progress bar and converted by the server before the ad is sent
  const [videoValue, setVideoValue] = useState<VideoValue>(() => initialListing?.video
    ? { video: initialListing.video, autoplay: Boolean(initialListing.video.autoplay), removed: false, busy: false }
    : emptyVideoValue);
  // Dynamic inputs of the category (admin: form element → form group → category), values by element id
  const [fieldValues, setFieldValues] = useState<Record<number, string>>(() =>
    Object.fromEntries((initialListing?.fields ?? []).map((item: ListingField) => [item.field_id, item.value])));
  const [fieldOptions, setFieldOptions] = useState(initialFieldOptions);
  const [fieldsLoading, setFieldsLoading] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [fieldAttempt, setFieldAttempt] = useState(0);
  useEffect(() => {
    if (!data.category) return;
    if (!fieldAttempt && initialListing && data.category === String(initialListing.categoryId) && initialFieldOptions.length) {
      setFieldOptions(initialFieldOptions);
      return;
    }
    const controller = new AbortController();
    setFieldsLoading(true); setFieldError("");
    fetch(`/api/ad-options/${encodeURIComponent(data.category)}`, { signal: controller.signal })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data)) throw new Error(payload.message || "Kateqoriya xüsusiyyətləri yüklənmədi.");
        if (!controller.signal.aborted) setFieldOptions(payload.data);
      }).catch(error => { if (!controller.signal.aborted) setFieldError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setFieldsLoading(false); });
    return () => controller.abort();
  }, [initialListing, initialFieldOptions, data.category, fieldAttempt]);
  const setFieldValue = (id: number, value: string) => setFieldValues(current => ({ ...current, [id]: value }));
  /** Select: the stored value may be the option text (an existing ad), the form works with the option index */
  const selectedIndex = (option: ListingFieldOption) => {
    const value = fieldValues[option.id] ?? "";
    return option.options.find(item => item.index === value || item.value === value)?.index ?? "";
  };
  const apartmentTransaction = fieldOptions.find(option => option.id === APARTMENT_TRANSACTION_FIELD);
  const apartmentRental = data.category === APARTMENTS_CATEGORY
    && apartmentTransaction !== undefined && selectedIndex(apartmentTransaction) === APARTMENT_RENT_OPTION;
  const checked = (option: ListingFieldOption) => ["1", "true", "on", "yes"].includes((fieldValues[option.id] ?? "").trim().toLowerCase());
  const operatorField = mobileNumberCategory ? fieldOptions.find(option => option.id === MOBILE_OPERATOR_FIELD) : undefined;
  const operatorName = operatorField?.options.find(option => option.index === selectedIndex(operatorField))?.value;
  const listingTitle = generatedCover ? [generatedNumberText, generatedNumberText && operatorName].filter(Boolean).join(" · ") : data.title;
  const editorFieldOptions = fieldOptions.filter(option => !(mobileNumberCategory && option.id === MOBILE_NUMBER_FIELD));
  const requiredMobileOptions = shortMobileForm ? editorFieldOptions.filter(option => option.required || option.id === MOBILE_OPERATOR_FIELD) : [];
  const optionalMobileOptions = shortMobileForm ? editorFieldOptions.filter(option => !requiredMobileOptions.includes(option)) : [];

  function valueForField(option: ListingFieldOption) {
    if (mobileNumberCategory && option.id === MOBILE_NUMBER_FIELD) return generatedNumberText;
    if (option.type === "checkbox") return checked(option) ? "1" : "";
    return option.options.length ? selectedIndex(option) : (fieldValues[option.id] ?? "").trim();
  }
  const [stores,setStores]=useState<{id:number;title:string}[]>([]);
  const [storesLoading,setStoresLoading]=useState(false);
  const [storesError,setStoresError]=useState("");
  const [storesAttempt,setStoresAttempt]=useState(0);
  useEffect(()=>{
    if(!customer)return;
    const controller=new AbortController();setStoresLoading(true);setStoresError("");
    void fetch("/api/my/ownerships",{signal:controller.signal,cache:"no-store"}).then(async response=>{const payload=await response.json();if(!response.ok||!Array.isArray(payload.data))throw new Error("Invalid stores");if(!controller.signal.aborted)setStores(payload.data);}).catch(()=>{if(!controller.signal.aborted)setStoresError("Mağazalar yüklənmədi.");}).finally(()=>{if(!controller.signal.aborted)setStoresLoading(false);});
    return()=>controller.abort();
  },[customer,storesAttempt]);
  const [subway, setSubway] = useState(initialListing?.subwayId ? String(initialListing.subwayId) : "");
  const categoryOptions = data.category && initialListing && !categories.options.some(option => option.value === data.category) && String(initialListing.categoryId) === data.category
    ? [...categories.options, { value: data.category, label: `Kateqoriya №${data.category}` }]
    : categories.options;
  const categoryLabel = categoryOptions.find(option => option.value === data.category)?.label || "";
  // The cover ("Ön şəkil") is always the picture at index 0: an existing listing opens with its cover moved to the front
  const [photos, setPhotos] = useState<Photo[]>(() => {
    const existing = initialListing?.photos.map((photo, index) => ({
      id: `existing-${index}`, url: photo.url, name: photo.filename, existingName: photo.filename,
    })) ?? [];
    const coverIndex = existing.findIndex(photo => photo.existingName === initialListing?.coverFilename);
    return coverIndex > 0 ? [existing[coverIndex], ...existing.filter((_, index) => index !== coverIndex)] : existing;
  });
  const storeOptions = [{ value: "personal", label: "Şəxsi elan" }, ...stores.map(store => ({ value: String(store.id), label: store.title }))];
  if (initialListing?.ownershipId && !storeOptions.some(store => store.value === String(initialListing.ownershipId))) {
    storeOptions.push({ value: String(initialListing.ownershipId), label: `Mağaza №${initialListing.ownershipId}` });
  }
  useEffect(() => {
    if (!customer) return;
    setData(current => ({ ...current, first: current.first || customer.name, last: current.last || customer.last_name, email: current.email || customer.email, phone: current.phone || customer.mobile_number.replace(/^\+?994/, "0") }));
  }, [customer]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sameHours, setSameHours] = useState(false);
  const [hours, setHours] = useState(days.map((day, i) => ({ day, start: i === 5 ? "10:00" : i === 6 ? "12:00" : "09:00", end: i === 5 ? "16:00" : i === 6 ? "17:00" : "18:00" })));
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [date, setDate] = useState("");
  const photoRef = useRef<Photo[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setDate(new Intl.DateTimeFormat("az-AZ", {dateStyle:"short",timeStyle:"short"}).format(new Date())); return () => photoRef.current.forEach(photo => URL.revokeObjectURL(photo.url)); }, []);
  const field = (key: keyof typeof data) => ({ value: data[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setData(current => ({...current,[key]:event.target.value})) });
  function addPhotos(files: FileList | null) {
    if (!files) return;
    const added: Photo[] = []; let message = "";
    for (const file of Array.from(files)) {
      if (!["image/jpeg","image/png"].includes(file.type) || file.size > 5 * 1024 * 1024) { message = "Yalnız 5 MB-dək JPG və PNG şəkillər qəbul edilir."; continue; }
      if (photos.length + added.length >= 20) { message = "Maksimum 20 şəkil əlavə edə bilərsiniz."; break; }
      added.push({id:crypto.randomUUID(),url:URL.createObjectURL(file),name:file.name,file});
    }
    const next = [...photos,...added]; photoRef.current = next; setPhotos(next); setError(message);
  }
  /** Dragging a picture changes only its index in the array; `images` of the payload is sent in this order */
  const photoOrder = useDragReorder(photos, next => { photoRef.current = next; setPhotos(next); }, submitting);
  function removePhoto(photo: Photo) { const next = photos.filter(item => item.id !== photo.id); if (photo.file) URL.revokeObjectURL(photo.url); photoRef.current = next; setPhotos(next); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setNotice("");
    if (submitLock.current) return;
    if (!loggedIn) {
      if (shortMobileForm) openLoginModal();
      else setError("Elan yerləşdirmək üçün hesabınıza daxil olun.");
      return;
    }
    if (!traceId) { setError("Yükləmə sessiyasının hazırlanmasını gözləyin."); return; }
    if (plateCategory && !validPlate) { setError("Qeydiyyat nişanını tam daxil edin."); return; }
    if (mobileNumberCategory && !mobileNumber) { setError("Mobil nömrənin prefiksini və son 7 rəqəmini daxil edin."); return; }
    const normalizedPrice = shortMobileForm ? normalizeFilterNumber(data.price, "decimal") : data.price;
    if (shortMobileForm && normalizedPrice === undefined) { setError("Qiyməti rəqəmlə daxil edin."); return; }
    if (!generatedCover && !photos.length) { setError("Minimum 1 şəkil əlavə edin."); inputRef.current?.focus(); return; }
    if (videoValue.busy) { setError("Video hələ yüklənir və ya emal olunur. Hazır olanda elanı göndərin."); return; }

    if (!categoryOptions.some(option => option.value === data.category) || !cities.options.some(option => option.value === data.city)) { setError("Kateqoriya və şəhər seçin."); return; }
    if (isLost && (!data.lostAt || new Date(data.lostAt).getTime() > Date.now())) { setError("İtmə vaxtı boş və ya gələcək tarix ola bilməz."); return; }
    if (isLost && rewardEnabled && !(Number(data.reward) > 0)) { setError("Mükafat məbləğini daxil edin."); return; }
    if (fieldsLoading || fieldError) { setError(fieldError || "Kateqoriya xüsusiyyətləri yüklənir, bir az gözləyin."); return; }
    const missing = fieldOptions.filter(option => option.required && !valueForField(option));
    if (missing.length) {
      setError(`Doldurulmalı sahələr: ${missing.map(option => option.title).join(", ")}`);
      document.getElementById(`listing-field-${missing[0].id}`)?.focus();
      return;
    }

    submitLock.current = true; setSubmitting(true); setError("");
    let completed = false;
    try {
      let coverPhoto: Omit<Photo, "url"> | undefined;
      if (validPlate || mobileNumber) {
        const key = `${traceId}:${data.category}:${generatedNumberText}:${validPlate ? plateLayout : ""}`;
        if (uploadedGeneratedCover.current?.key !== key) {
          setNotice("Nömrənin üz qabığı hazırlanır…");
          const cover = validPlate ? await createPlateCover(validPlate, plateLayout) : await createMobileNumberCover(mobileNumber!);
          uploadedGeneratedCover.current = { key, name: await uploadImage(traceId, cover) };
        }
        coverPhoto = { id: key, name: generatedNumberText, uploadedName: uploadedGeneratedCover.current.name };
      }
      const photosToUpload = coverPhoto ? [coverPhoto] : photos;
      if (initialListing && photosToUpload.some(photo => photo.existingName) && copiedPhotos.current?.traceId !== traceId) {
        setNotice("Elanın mövcud şəkilləri hazırlanır…");
        const response = await fetch(`/api/uploads/traces/${encodeURIComponent(traceId)}/self-files`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: initialListing.id }),
        });
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data?.added)) throw new Error(payload.message || "Mövcud şəkillər hazırlanmadı.");
        const names = new Set<string>(payload.data.added);
        if (photosToUpload.some(photo => photo.existingName && !names.has(photo.existingName))) {
          throw new Error("Bəzi mövcud şəkillər sessiyaya köçürülmədi. Yenidən cəhd edin.");
        }
        copiedPhotos.current = { traceId, names };
      }

      const uploaded: { id: string; name: string }[] = [];
      for (const [index, photo] of photosToUpload.entries()) {
        let name = photo.uploadedName;
        if (photo.existingName) {
          if (!copiedPhotos.current?.names.has(photo.existingName)) throw new Error(`${photo.name}: mövcud şəkil köçürülmədi.`);
          name = photo.existingName;
        }
        if (!name) {
          if (!photo.file) throw new Error("Şəkli yenidən seçin.");
          setNotice(`Şəkillər yüklənir: ${index+1}/${photosToUpload.length}`);
          name = await uploadImage(traceId, photo.file);
          setPhotos(current => current.map(item => item.id === photo.id ? {...item, uploadedName: name} : item));
        }
        uploaded.push({ id: photo.id, name });
      }
      // Sent in the order on the screen: images[0] is the cover
      const images = uploaded.map(photo => photo.name);
      // Every input of the category: a select sends its option index, a ticked checkbox "1", empty inputs are left out
      const fields = fieldOptions.flatMap(option => {
        const value = valueForField(option);
        return value ? [{ field_id: option.id, value }] : [];
      });
      setNotice(initialListing ? "Dəyişikliklər saxlanılır…" : "Elan göndərilir…");
      const response = await fetch(initialListing ? `/api/my/ads/${initialListing.id}` : "/api/my/ads", {
        method: initialListing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: Number(data.category),
          city_id: Number(data.city),
          subway_id: data.city === "1" && subway ? Number(subway) : null,
          ownership_id: data.store && data.store !== "personal" ? Number(data.store) : null,
          description: shortMobileForm ? data.description.trim() || "Mobil nömrə satılır." : data.description,
          price: Number(normalizedPrice),
          // Address and map are optional
          address: data.address.trim() || null,
          ...(coordinates ? { latitude: Number(coordinates.latitude.toFixed(7)), longitude: Number(coordinates.longitude.toFixed(7)) } : {}),
          title_product: listingTitle,
          trace_id: traceId,
          images,
          fields,
          // A new video (the ad has none yet, or it was replaced) goes with the allowed autoplay; a removed one is taken off.
          // The autoplay checkbox of an unchanged video was saved at once (see VideoField).
          ...(videoValue.video && videoValue.video.id !== initialListing?.video?.id ? { video_id: videoValue.video.id, video_autoplay: videoValue.autoplay } : {}),
          ...(initialListing && videoValue.removed && !videoValue.video ? { video_remove: true } : {}),
          ...(!initialListing ? { apply_type: "none", apply_value: null, ad_type: variant } : {}),
          ...(isLost ? {
            lost_at: data.lostAt,
            estimated_at: data.approximateAt || null,
            reward_enabled: rewardEnabled,
            ...(rewardEnabled ? { reward_amount: Number(data.reward) } : {}),
          } : {}),
        }),
      });
      const payload = await response.json();
      if (!response.ok || payload.success === false) {
        const details = payload.errors && typeof payload.errors === "object" ? [...new Set(Object.values(payload.errors).flat().filter(value => typeof value === "string"))].join(" ") : "";
        throw new Error(details || payload.message || (initialListing ? "Elan yenilənmədi." : "Elan yaradılmadı."));
      }
      completed = true;
      router.replace(initialListing ? "/account/listings?updated=1" : "/account/listings?created=1"); router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : initialListing ? "Elan yenilənmədi." : "Elan yaradılmadı."); }
    finally { if (!completed) { submitLock.current = false; setSubmitting(false); setNotice(""); } }
  }
  const image = photos[0]?.url;
  const previewImage = plateCategory
    ? validPlate ? <PlatePreview plate={validPlate} layout={plateLayout}/> : <strong>Qeydiyyat nişanını daxil edin</strong>
    : mobileNumberCategory
      ? mobileNumber ? <MobileNumberPreview number={mobileNumber}/> : <strong>Mobil nömrəni daxil edin</strong>
      : image ? <img src={image} alt={listingTitle || "Elanın ön şəkli"}/> : <><ImageIcon size={62}/><strong>Şəkil əlavə edilməyib</strong></>;
  const categoryField = <div><label htmlFor="listing-category">Kateqoriya seçimi <em>*</em></label><CustomSelect id="listing-category" name="category" label="Kateqoriya seçimi" required value={data.category} onChange={value => {
    if (value === data.category) return;
    setData(current => ({ ...current, category: value }));
    setFieldValues({});
    setFieldOptions([]);
    setFieldError("");
    setFieldAttempt(0);
  }} options={categoryOptions} disabled={categories.loading || !!categories.error} loading={categories.loading}/>{categories.error && <p role="alert">{categories.error} <button type="button" onClick={categories.retry}>Yenidən cəhd et</button></p>}</div>;
  const numberField = <div className={styles.full}>
    <fieldset className={styles.plateFieldset}>
      <legend>Elana qoyulan mobil nömrə <em>*</em></legend>
      <MobileNumberFields number={mobileNumberDraft} onChange={setMobileNumberDraft} hintId="listing-mobile-number-hint" />
      <p id="listing-mobile-number-hint" className={styles.help}>Tam nömrəni yapışdıra bilərsiniz.</p>
    </fieldset>
  </div>;
  const cityFields = {
    idPrefix: "listing", cities, city: data.city, metro: subway, cityRequired: true,
    onCityChange: (value: string) => { setData(current => ({ ...current, city: value })); setSubway(""); },
    onMetroChange: setSubway,
  };
  const storeField = <div><label htmlFor="listing-store">Mağaza</label><CustomSelect id="listing-store" name="store" label="Mağaza" value={data.store} onChange={value => setData(current => ({...current,store:value}))} disabled={storesLoading} options={storeOptions}/>{storesError && <p role="alert">{storesError} <button type="button" onClick={() => setStoresAttempt(value => value + 1)}>Yenidən cəhd et</button></p>}</div>;
  const videoField = <VideoField value={videoValue} onChange={setVideoValue} disabled={submitting} listingId={initialListing?.id} savedVideoId={initialListing?.video?.id} premium={initialListing?.level === "premium"}/>;
  const addressField = <AddressPicker address={data.address} coordinates={coordinates} required={false} onChange={(address, point) => {
    setData(current => ({...current,address}));
    setCoordinates(point);
  }}/>;
  const fieldsStatus = fieldsLoading ? <LoadingSpinner label="Xüsusiyyətlər yüklənir"/>
    : fieldError ? <p role="alert">{fieldError} <button type="button" onClick={() => { setFieldError(""); setFieldAttempt(current => current + 1); }}>Yenidən cəhd et</button></p> : null;
  const traceStatus = !traceId && (traceError
    ? <p role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p>
    : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>);
  const publishLabel = initialListing ? "Dəyişiklikləri saxla" : "Elanı yerləşdir";
  const publishDisabled = submitting || videoValue.busy || (!traceId && (!shortMobileForm || loggedIn));
  const publishText = submitting ? "Göndərilir…" : videoValue.busy ? "Video hazırlanır…"
    : shortMobileForm && !loggedIn ? "Daxil ol" : publishLabel;
  const editorTitle = shortMobileForm
    ? initialListing ? "Mobil nömrə elanını redaktə et" : "Mobil nömrə elanı yerləşdir"
    : initialListing ? typeConfig.editTitle : typeConfig.createTitle;
  const openMobileLogin = () => openLoginModal();

  function renderCategoryField(option: ListingFieldOption) {
    const id = `listing-field-${option.id}`;
    const mark = option.required && <em>*</em>;
    if (apartmentRental && option.id === RENT_PERIOD_FIELD && !option.options.length) {
      const current = fieldValues[option.id] ?? "";
      const options = current && !rentalPeriodOptions.some(option => option.value === current)
        ? [...rentalPeriodOptions, { value: current, label: current }] : rentalPeriodOptions;
      return <div key={option.id}><label htmlFor={id}>{option.title} {mark}</label>
        <CustomSelect id={id} name={`field_${option.id}`} label={option.title} required={option.required}
          value={current} onChange={value => setFieldValue(option.id, value)} options={options} />
      </div>;
    }
    if (option.type === "checkbox") return <label key={option.id} className={styles.check}>
      <input id={id} type="checkbox" checked={checked(option)} onChange={event => setFieldValue(option.id, event.target.checked ? "1" : "")}/>{option.title} {mark}
    </label>;
    if (option.options.length) return <div key={option.id}><label htmlFor={id}>{option.title} {mark}</label>
      <CustomSelect id={id} name={`field_${option.id}`} label={option.title} required={option.required}
        value={selectedIndex(option)} onChange={value => setFieldValue(option.id, value)}
        options={option.options.filter(item => !item.disabled || item.index === selectedIndex(option)).map(item => ({ value: item.index, label: item.value }))}/>
    </div>;
    return <label key={option.id}>{option.title} {mark}<input id={id} required={option.required} maxLength={option.max && option.max > 0 ? option.max : undefined}
      placeholder={option.placeholder || `${option.title} daxil edin`} value={fieldValues[option.id] ?? ""} onChange={event => setFieldValue(option.id, event.target.value)}/></label>;
  }

  return <div className={styles.page} data-listing-editor data-short-number-form={shortMobileForm || undefined}><div className="page-shell">
    {initialListing && error && <div className={styles.editToast}>
      <span role="alert">{error}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setError("")}><X size={18}/></button>
    </div>}
    <div className={styles.heading} inert={mobileViewport && previewOpen}><Link href={initialListing ? "/account/listings" : "/full-search"} aria-label="Elanlara qayıt"><ArrowLeft size={22}/></Link><h1>{editorTitle}</h1></div>
    <div className={styles.layout}>
      <form ref={editorRef} id="listing-editor-form" className={styles.form} onSubmit={submit} inert={submitting || (mobileViewport && previewOpen)}>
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
                    if (isNumericFilterDraft(price, "decimal")) setData(current => ({ ...current, price }));
                  }} />
              </label>
              <CityMetroFields {...cityFields} className={styles.full} showMetro={false} />
              {requiredMobileOptions.filter(option => option.id !== MOBILE_OPERATOR_FIELD).map(renderCategoryField)}
            </div>
            {fieldsStatus}
          </section>
          <section className={`${styles.panel} ${styles.mobileNumberPanel}`}>
            <details className={styles.mobileListingDetails}>
              <summary>Əlavə məlumat <small>İstəyə bağlı</small><ChevronRight size={17} aria-hidden="true"/></summary>
              <div className={styles.fields}>
                <label className={styles.full}>Qeyd
                  <textarea maxLength={200} placeholder="Nömrə haqqında əlavə məlumat" {...field("description")}/>
                </label>
                {optionalMobileOptions.map(renderCategoryField)}
                {storeOptions.length > 1 || storesError ? storeField : null}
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
            <div className={styles.mobileListingContact}>
              <h2>Əlaqə telefonu</h2>
              <p>{loggedIn ? data.phone || "Hesabınızdakı nömrə" : "Hesabınızdakı nömrə"}</p>
            </div>
            {loggedIn && traceStatus}
            {error && !initialListing && <p className={styles.error} role="alert">{error}</p>}
            {notice && <p className={styles.info} role="status">{notice}</p>}
            <button className={styles.submit} type={loggedIn ? "submit" : "button"} onClick={loggedIn ? undefined : openMobileLogin}
              disabled={publishDisabled} aria-busy={submitting}>{publishText} <ArrowRight size={21}/></button>
          </section>
        </> : <>
        <section className={styles.panel}>{traceStatus}<h2>{typeConfig.panelTitle}</h2><div className={styles.fields}>
          {categoryField}
          {plateCategory ? <div className={styles.full}>
            <fieldset className={styles.plateFieldset}>
              <legend>Qeydiyyat nişanı <em>*</em></legend>
              <PlateNumberFields plate={plateDraft} onChange={setPlateDraft} hintId="listing-plate-hint" />
              <p id="listing-plate-hint" className={styles.help}>Tam nömrəni də yapışdıra bilərsiniz. Elanın adı nömrədən yaranır.</p>
            </fieldset>
          </div> : mobileNumberCategory ? numberField : <label>Elanın adı <em>*</em><input required maxLength={100} placeholder="Placeholder text..." {...field("title")}/></label>}
          <label>{priceLabel} <em>*</em><input required type="number" min="0" step="0.01" placeholder="Placeholder text..." {...field("price")}/></label>
          <CityMetroFields {...cityFields} />
          {storeField}
          {isLost && <>
            <label>İtmə vaxtı <em>*</em><input required type="datetime-local" {...field("lostAt")}/></label>
            <label>Təxmini vaxt <em>*</em><input required type="datetime-local" {...field("approximateAt")}/></label>
          </>}
          <label className={styles.full}>{typeConfig.descriptionLabel} <em>*</em><div className={styles.textarea}><textarea required maxLength={200} placeholder="Ətraflı məlumat əlavə edin" {...field("description")}/><span>{data.description.length}/200</span></div></label>
        </div>
          {isLost && <div className={styles.reward}>
            <Gift className={styles.rewardIcon} size={44}/>
            <div className={styles.rewardBody}><div className={styles.rewardHeading}><strong>Tapan şəxsə mükafat verilir</strong><button type="button" role="switch" aria-checked={rewardEnabled} aria-label="Tapan şəxsə mükafat verilir" className={`${styles.switch} ${rewardEnabled ? styles.switchOn : ""}`} onClick={() => setRewardEnabled(current => !current)}><span/></button></div>
              <p>Bu seçimi aktivləşdirdiyiniz halda mükafat məbləğini qeyd edə bilərsiniz.</p>
              <label>Mükafat məbləği (AZN)<input type="number" min="0.01" step="0.01" required={rewardEnabled} disabled={!rewardEnabled} placeholder="Məsələn: 300" {...field("reward")}/></label>
            </div>
          </div>}
        </section>
        {data.category && (!generatedCover || fieldsLoading || fieldError || editorFieldOptions.length > 0) && <section className={styles.panel}><h2>Əlavə xüsusiyyətlər</h2>
          {fieldsStatus ?? (!editorFieldOptions.length ? <p className={styles.help}>Bu kateqoriya üçün əlavə xüsusiyyət yoxdur.</p>
            : <div className={styles.fields}>{editorFieldOptions.map(renderCategoryField)}</div>)}
        </section>}
        {plateCategory ? <section className={styles.panel}>
          <h2>Nömrənin görünüşü</h2>
          <div className={styles.plateLayouts} role="group" aria-label="Nömrənin düzülüşü">
            {(["long", "short"] as const).map(layout => <button type="button" key={layout} aria-pressed={plateLayout === layout} onClick={() => setPlateLayout(layout)}>{plateLayoutLabels[layout]}</button>)}
          </div>
          <div className={styles.plateCover}>{validPlate ? <PlatePreview plate={validPlate} layout={plateLayout} /> : <p>Nömrəni daxil etdikdə burada görünəcək.</p>}</div>
        </section> : mobileNumberCategory ? <section className={styles.panel}>
          <h2>Nömrənin üz qabığı</h2>
          <div className={styles.plateCover}>{mobileNumber ? <MobileNumberPreview number={mobileNumber} /> : <p>Nömrəni daxil etdikdə burada görünəcək.</p>}</div>
        </section> : <section className={styles.panel}><h2>Şəkillər</h2><p className={styles.subtitle}>Məhsulunuzu daha yaxşı təqdim etmək üçün aydın və keyfiyyətli şəkillər əlavə edin.</p>
          <label className={styles.upload} onDragOver={event => event.preventDefault()} onDrop={event => {event.preventDefault();addPhotos(event.dataTransfer.files);}}><UploadCloud size={31}/><strong>Şəkil əlavə edin</strong><span>JPG, PNG formatında, maksimum 5 MB<br/>Minimum 1 şəkil əlavə olunur</span><input ref={inputRef} type="file" accept="image/jpeg,image/png" multiple onChange={event => {addPhotos(event.target.files);event.target.value="";}}/></label>
          <h3>Əlavə edilən şəkillər <span>({photos.length}/20)</span></h3><div className={styles.photos}>{photos.length ? photos.map((photo, index) => <div key={photo.id} {...photoOrder.bind(index, styles.photo)}><ReorderButtons reorder={photoOrder} index={index}/><button type="button" aria-label={index === 0 ? "Ön şəkil" : "Ön şəkil et"} className={index === 0 ? styles.cover : ""} onClick={() => photoOrder.move(index, 0)}><img src={photo.url} alt={photo.name}/>{index === 0 && <span>Ön şəkil</span>}</button><button type="button" className={styles.remove} aria-label="Şəkli sil" onClick={() => removePhoto(photo)}><Trash2 size={15}/></button></div>) : <p>Şəkil əlavə edildikdən sonra burada görünəcək</p>}</div>
          <div className={styles.info}><Info size={17}/>İpucu: Birinci şəkil ön şəkildir. Şəklin üzərinə kliklədikdə o, birinci yerə keçir; sıranı dəyişmək üçün şəkli sürükləyib istədiyiniz yerə buraxın.</div>
        </section>}
        <section className={styles.panel}><h2>Video</h2><p className={styles.subtitle}>İstəyə görə: elanınızı videoyla təqdim edin. Video elanın içində «Videoya bax» düyməsi ilə göstəriləcək və siyahılarda video işarəsi çıxacaq.</p>
          {videoField}
        </section>
        <section className={styles.panel}><h2>Məhsul və ya xidmət üçün məkan təyin edin</h2>{addressField}</section>
        {typeConfig.workHours && <section className={styles.panel}><h2>İş saatları</h2><label className={styles.radio}><input type="radio" name="hours" checked={sameHours} onChange={() => setSameHours(true)}/>Hər gün eyni saatlarda</label><label className={styles.radio}><input type="radio" name="hours" checked={!sameHours} onChange={() => setSameHours(false)}/>Fərqli iş qrafiki</label>
          {(sameHours ? hours.slice(0,1) : hours).map(row => <div className={styles.hours} key={row.day}><strong>{sameHours ? "Hər gün" : row.day}</strong><input aria-label={`${row.day} açılış`} type="time" value={row.start} onChange={event => setHours(current => current.map(item => sameHours || item.day === row.day ? {...item,start:event.target.value} : item))}/><span>–</span><input aria-label={`${row.day} bağlanış`} type="time" value={row.end} onChange={event => setHours(current => current.map(item => sameHours || item.day === row.day ? {...item,end:event.target.value} : item))}/>{!sameHours && <button type="button" aria-label={`${row.day} sil`} onClick={() => setHours(current => current.filter(item => item.day !== row.day))}><Trash2 size={17}/></button>}</div>)}
          {!sameHours && <button type="button" className={styles.addDay} disabled={hours.length === 7} onClick={() => {const day = days.find(day => !hours.some(row => row.day === day));if(day)setHours(current => [...current,{day,start:"09:00",end:"18:00"}]);}}><Plus size={17}/>Gün əlavə et</button>}
        </section>}
        <section className={styles.panel}><h2>Əlaqə məlumatlarınız</h2><div className={styles.fields}>
          <label>Ad <em>*</em><input required autoComplete="given-name" placeholder="Adınızı yazın" {...field("first")}/></label><label>Soyad <em>*</em><input required autoComplete="family-name" placeholder="Soyadınızı yazın" {...field("last")}/></label>
          <label>E-mail <em>*</em><input required type="email" autoComplete="email" placeholder="E-mail ünvanınızı yazın" {...field("email")}/></label><label>{mobileNumberCategory ? "Əlaqə telefonu" : "Mobil nömrə"} <em>*</em><div className={styles.phone}><span>🇦🇿</span><strong>+994</strong><input required type="tel" autoComplete="tel-national" pattern="[0-9 ()-]{9,16}" placeholder="(050) 000-00-00" {...field("phone")}/></div></label>
          {!loggedIn && (["password","confirm"] as const).map(key => <label key={key}>{key === "password" ? "Şifrə" : "Şifrənin təkrarı"} <em>*</em><div className={styles.password}><input required minLength={8} autoComplete="new-password" type={visible[key] ? "text" : "password"} placeholder={key === "password" ? "Şifrənizi yazın" : "Şifrənizi təkrarlayın"} {...field(key)}/><button type="button" aria-label="Şifrəni göstər/gizlət" onClick={() => setVisible(current => ({...current,[key]:!current[key]}))}>{visible[key] ? <EyeOff size={20}/> : <Eye size={20}/>}</button></div></label>)}
        </div><div className={styles.info}><Info size={17}/>Gizliliyinizi qoruyuruq. Məlumatlarınızı üçüncü şəxslərlə paylaşmırıq.</div>{error && <p className={styles.error} role={initialListing ? undefined : "alert"}>{error}</p>}{notice && <p className={styles.info} role="status">{notice}</p>}<button className={styles.submit} type="submit" disabled={!traceId || submitting || videoValue.busy} aria-busy={submitting}>{submitting ? "Göndərilir…" : videoValue.busy ? "Video hazırlanır…" : initialListing ? "Dəyişiklikləri saxla" : "Elanı yerləşdir"} <ArrowRight size={21}/></button></section>
        </>}
      </form>
      <button ref={previewTrigger} type="button" className={styles.previewTrigger} aria-label="Elanın önbaxışını aç" aria-expanded={previewOpen} aria-controls="listing-mobile-preview" onClick={() => { editorScroll.current = window.scrollY; setPreviewOpen(true); }}><Eye size={25}/></button>
      <div className={styles.mobilePublish} inert={previewOpen}>
        <button type={shortMobileForm && !loggedIn ? "button" : "submit"} form="listing-editor-form"
          onClick={shortMobileForm && !loggedIn ? openMobileLogin : undefined} disabled={publishDisabled}>
          {shortMobileForm ? publishText : publishLabel}<ArrowRight size={19}/>
        </button>
      </div>
      <aside ref={previewRef} id="listing-mobile-preview" className={`${styles.preview} ${previewOpen ? styles.previewOpen : ""}`} role={mobileViewport ? "dialog" : undefined} aria-modal={mobileViewport && previewOpen ? true : undefined} aria-label="Elanın önbaxışı" inert={mobileViewport && !previewOpen}><header className={styles.mobilePreviewHeader}><button ref={previewBack} type="button" onClick={closePreview} aria-label="Redaktəyə qayıt"><ArrowLeft size={20}/></button><strong>Elanınız belə görünəcək</strong></header><h2>Elanınız belə görünəcək</h2>{shortMobileForm ? <div className={styles.previewCard}>
        <div className={styles.mobileListingPreview}>
          <div className={styles.previewImage}>{previewImage}</div>
          <div className={styles.mobileListingPreviewInfo}>
            <strong>{data.price || "—"} ₼</strong>
            {operatorName && <span>{operatorName}</span>}
            {data.city && <span>{cities.options.find(city => city.value === data.city)?.label}</span>}
          </div>
          {data.description.trim() && <p>{data.description.trim()}</p>}
        </div>
      </div> : <div className={styles.previewCard}><nav>Ana səhifə <ChevronRight size={15}/>{categoryLabel || "Kateqoriya"}<ChevronRight size={15}/>Elan</nav><div className={styles.previewTitle}><h3>{listingTitle || "Elanın adı burada görünəcək"}</h3><MoreHorizontal size={23}/></div><div className={styles.previewGrid}><div><div className={styles.previewImage}>{previewImage}</div><div className={styles.facts}>{[[priceLabel,`${data.price || 0} ₼`],["Kateqoriya",categoryLabel || "Seçin"],["Tarix",date],["Elan nömrəsi","—"]].map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className={styles.description}><h4>{isLost ? "İtkin haqqında məlumat" : "Elanın təsviri"}</h4>{isLost && rewardEnabled && data.reward && <div className={styles.rewardPreview}><Gift size={17}/>{data.reward} ₼ mükafat</div>}<p>{data.description || "Elan haqqında daxil etdiyiniz məlumat burada görünəcək."}</p><span>Daha ətraflı →</span></div><div className={styles.stats}><span><Eye size={12}/>Baxış: 0</span><span>ID: —</span><span>Saxla</span><span>24 saat qalır</span></div></div><div className={styles.seller}><strong className={styles.price}>{data.price || 0} ₼</strong><div className={styles.owner}><span className={styles.avatar}/><div><small>Elan sahibi</small><strong>{[data.first,data.last].filter(Boolean).join(" ") || "İstifadəçi"}</strong><small className={styles.green}>● Onlayndır</small></div></div><p className={styles.green}><CircleCheck size={13}/>Aktivdir</p><div className={styles.previewActions}><span>İzlə</span><span className={styles.green}><Phone size={13}/>+994 {data.phone || "50 000 00 00"}</span><span>Mesaj yaz</span></div><div className={styles.miniPanel}><strong>Ünvan</strong><span className={styles.blue}>Xəritədə göstər →</span><div className={styles.miniMap}><MapPin size={31}/>{data.address && <small>{data.address}</small>}</div></div><div className={styles.safety}><ShieldCheck size={26}/><div><strong>Təhlükəsiz alış-veriş üçün məsləhətlər</strong><p>Nağd ödəniş edərkən diqqətli olun.</p><span>Ətraflı oxu →</span></div></div></div></div></div>}<footer className={styles.mobilePreviewFooter}><button type="button" onClick={closePreview}>Redaktəyə qayıt</button><button type="button" disabled={publishDisabled} onClick={() => { if (shortMobileForm && !loggedIn) { closePreview(); openMobileLogin(); } else publishPreview(); }}>{shortMobileForm ? publishText : initialListing ? "Yadda saxla" : "Elanı yerləşdir"}<ArrowRight size={17}/></button></footer></aside>
    </div>
  </div></div>;
}
