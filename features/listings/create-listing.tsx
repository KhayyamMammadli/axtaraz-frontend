"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { CityMetroFields } from "./city-metro-fields";
import { AddressPicker, type Coordinates } from "./address-picker";
import { uploadImage } from "@/features/uploads/upload-image";
import { CustomSelect } from "@/components/custom-select";
import type { EditableListing, ListingField, ListingFieldOption } from "./edit-api";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { useSession } from "@/features/auth/session";
import { ArrowLeft, ArrowRight, UploadCloud, ImageIcon, Info, Trash2, Plus, Eye, EyeOff, MapPin, ShieldCheck, Phone, CircleCheck, MoreHorizontal, ChevronRight, Gift, X } from "lucide-react";
import styles from "./create-listing.module.css";
const days = ["Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar"];
type Photo = { id: string; url: string; name: string; file?: File; uploadedName?: string; existingName?: string };
export function CreateListing({ variant = "offer", initialListing, initialFieldOptions = [] }: {
  variant?: "offer" | "wanted" | "lost";
  initialListing?: EditableListing;
  initialFieldOptions?: ListingFieldOption[];
}) {
  const router = useRouter();
  const categories = useBusinessOptions("product-categories");
  const cities = useBusinessOptions("cities");
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace();
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const copiedPhotos = useRef<{ traceId: string; names: Set<string> } | null>(null);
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
  const isLost = variant === "lost";
  const [rewardEnabled, setRewardEnabled] = useState(false);
  const isWanted = variant === "wanted";
  const priceLabel = isWanted ? "Təxmini büdcə" : "Qiymət";
  const [data, setData] = useState({
    category: initialListing ? String(initialListing.categoryId) : "",
    title: initialListing?.title ?? "",
    price: initialListing ? String(initialListing.price) : "",
    city: initialListing ? String(initialListing.cityId) : "",
    description: initialListing?.description ?? "",
    address: initialListing?.address || (initialListing?.coordinates
      ? `${initialListing.coordinates.latitude}, ${initialListing.coordinates.longitude}` : ""),
    first: "", last: "", email: "", phone: initialListing?.phone?.replace(/^\+?994/, "0") ?? "", password: "", confirm: "",
    store: initialListing ? (initialListing.ownershipId ? String(initialListing.ownershipId) : "personal") : "",
    lostAt: "", approximateAt: "", reward: "",
  });
  const [coordinates, setCoordinates] = useState<Coordinates | null>(initialListing?.coordinates ?? null);
  const [extraFields,setExtraFields]=useState({color:"",system:""});
  const [editFields, setEditFields] = useState<ListingField[]>(initialListing?.fields ?? []);
  const [fieldOptions, setFieldOptions] = useState(initialFieldOptions);
  const [fieldError, setFieldError] = useState("");
  const [fieldAttempt, setFieldAttempt] = useState(0);
  useEffect(() => {
    if (!initialListing || !data.category) return;
    if (!fieldAttempt && data.category === String(initialListing.categoryId) && initialFieldOptions.length) {
      setFieldOptions(initialFieldOptions);
      return;
    }
    const controller = new AbortController();
    fetch(`/api/product-options/${encodeURIComponent(data.category)}`, { signal: controller.signal })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data)) throw new Error(payload.message || "Kateqoriya xüsusiyyətləri yüklənmədi.");
        if (!controller.signal.aborted) setFieldOptions(payload.data);
      }).catch(error => { if (!controller.signal.aborted) setFieldError(error.message); });
    return () => controller.abort();
  }, [initialListing, initialFieldOptions, data.category, fieldAttempt]);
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
  const [photos, setPhotos] = useState<Photo[]>(() => initialListing?.photos.map((photo, index) => ({
    id: `existing-${index}`, url: photo.url, name: photo.filename, existingName: photo.filename,
  })) ?? []);
  const [cover, setCover] = useState(() => {
    const index = initialListing?.photos.findIndex(photo => photo.filename === initialListing.coverFilename) ?? -1;
    return initialListing?.photos.length ? `existing-${Math.max(index, 0)}` : "";
  });
  const editableFields = [...fieldOptions, ...editFields.filter(field => !fieldOptions.some(option => option.id === field.field_id))
    .map(field => ({ id: field.field_id, title: field.field_id === 1 ? "Rəng" : field.field_id === 2 ? "Əməliyyat sistemi" : `Xüsusiyyət №${field.field_id}` }))];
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
    const next = [...photos,...added]; photoRef.current = next; setPhotos(next); if (!cover && added.length) setCover(added[0].id); setError(message);
  }
  function removePhoto(photo: Photo) { const next = photos.filter(item => item.id !== photo.id); if (photo.file) URL.revokeObjectURL(photo.url); photoRef.current = next; setPhotos(next); if (cover === photo.id) setCover(next[0]?.id ?? ""); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setNotice("");
    if (submitLock.current) return;
    if (!loggedIn) { setError("Elan yerləşdirmək üçün hesabınıza daxil olun."); return; }
    if (!traceId) { setError("Yükləmə sessiyasının hazırlanmasını gözləyin."); return; }
    if (!coordinates && (!initialListing || data.address.trim())) { setError("Ünvanı axtarın və nəticələrdən məkanı seçin."); document.getElementById("listing-address")?.focus(); return; }
    if (!photos.length) { setError("Minimum 1 şəkil əlavə edin."); inputRef.current?.focus(); return; }

    if (!categoryOptions.some(option => option.value === data.category) || !cities.options.some(option => option.value === data.city)) { setError("Kateqoriya və şəhər seçin."); return; }
    if (!initialListing && variant !== "offer") { setError("Bu elan növünün create parametri hələ təqdim edilməyib."); return; }

    submitLock.current = true; setSubmitting(true); setError("");
    let completed = false;
    try {
      if (initialListing && photos.some(photo => photo.existingName) && copiedPhotos.current?.traceId !== traceId) {
        setNotice("Elanın mövcud şəkilləri hazırlanır…");
        const response = await fetch(`/api/uploads/traces/${encodeURIComponent(traceId)}/self-files`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: initialListing.id }),
        });
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.data?.added)) throw new Error(payload.message || "Mövcud şəkillər hazırlanmadı.");
        const names = new Set<string>(payload.data.added);
        if (photos.some(photo => photo.existingName && !names.has(photo.existingName))) {
          throw new Error("Bəzi mövcud şəkillər sessiyaya köçürülmədi. Yenidən cəhd edin.");
        }
        copiedPhotos.current = { traceId, names };
      }

      const uploaded: { id: string; name: string }[] = [];
      for (const [index, photo] of photos.entries()) {
        let name = photo.uploadedName;
        if (photo.existingName) {
          if (!copiedPhotos.current?.names.has(photo.existingName)) throw new Error(`${photo.name}: mövcud şəkil köçürülmədi.`);
          name = photo.existingName;
        }
        if (!name) {
          if (!photo.file) throw new Error("Şəkli yenidən seçin.");
          setNotice(`Şəkillər yüklənir: ${index+1}/${photos.length}`);
          name = await uploadImage(traceId, photo.file);
          setPhotos(current => current.map(item => item.id === photo.id ? {...item, uploadedName: name} : item));
        }
        uploaded.push({ id: photo.id, name });
      }
      const images = uploaded
        .sort((a, b) => Number(b.id === cover) - Number(a.id === cover))
        .map(photo => photo.name);
      const fields = (initialListing ? editFields : [
        { field_id: 1, value: extraFields.color },
        { field_id: 2, value: extraFields.system },
      ]).map(field => ({ ...field, value: field.value.trim() })).filter(field => field.value);
      setNotice(initialListing ? "Dəyişikliklər saxlanılır…" : "Elan göndərilir…");
      const response = await fetch(initialListing ? `/api/my/products/${initialListing.id}` : "/api/my/products", {
        method: initialListing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: Number(data.category),
          city_id: Number(data.city),
          subway_id: data.city === "1" && subway ? Number(subway) : null,
          ownership_id: data.store && data.store !== "personal" ? Number(data.store) : null,
          description: data.description,
          price: Number(data.price),
          ...(coordinates ?? {}),
          title_product: data.title,
          trace_id: traceId,
          images,
          fields,
          ...(!initialListing ? { apply_type: "none", apply_value: null } : {}),
        }),
      });
      const payload = await response.json();
      if (!response.ok || payload.success === false) {
        const details = payload.errors && typeof payload.errors === "object" ? [...new Set(Object.values(payload.errors).flat().filter(value => typeof value === "string"))].join(" ") : "";
        throw new Error(details || payload.message || (initialListing ? "Elan yenilənmədi." : "Elan yaradılmadı."));
      }
      completed = true;
      router.replace(initialListing ? "/account/listings?updated=1" : "/account/listings"); router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : initialListing ? "Elan yenilənmədi." : "Elan yaradılmadı."); }
    finally { if (!completed) { submitLock.current = false; setSubmitting(false); setNotice(""); } }
  }
  const image = photos.find(photo => photo.id === cover)?.url;
  return <div className={styles.page} data-listing-editor><div className="page-shell">
    {initialListing && error && <div className={styles.editToast}>
      <span role="alert">{error}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setError("")}><X size={18}/></button>
    </div>}
    <div className={styles.heading} inert={mobileViewport && previewOpen}><Link href={initialListing ? "/account/listings" : "/full-search"} aria-label="Elanlara qayıt"><ArrowLeft size={22}/></Link><h1>{initialListing ? isLost ? "İtkin elanı redaktə et" : isWanted ? "Axtarılır elanını redaktə et" : "Elanı redaktə et" : isLost ? "Yeni itkin elan yarat" : isWanted ? "Elan axtar" : "Yeni elan yerləşdir"}</h1></div>
    <div className={styles.layout}>
      <form ref={editorRef} id="listing-editor-form" className={styles.form} onSubmit={submit} inert={submitting || (mobileViewport && previewOpen)}>
        <section className={styles.panel}>{!traceId && (traceError ? <p role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p> : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>)}<h2>{isLost ? "İtkin haqqında məlumat" : "Elan haqqında məlumatlar"}</h2><div className={styles.fields}>
          <div><label htmlFor="listing-category">Kateqoriya seçimi <em>*</em></label><CustomSelect id="listing-category" name="category" label="Kateqoriya seçimi" required value={data.category} onChange={value => {
            if (value === data.category) return;
            setData(current => ({ ...current, category: value }));
            setExtraFields({ color: "", system: "" });
            setEditFields([]);
            setFieldOptions([]);
            setFieldError("");
            setFieldAttempt(0);
          }} options={categoryOptions} disabled={categories.loading || !!categories.error} loading={categories.loading}/>{categories.error&&<p role="alert">{categories.error} <button type="button" onClick={categories.retry}>Yenidən cəhd et</button></p>}</div>
          <label>Elanın adı <em>*</em><input required maxLength={100} placeholder="Placeholder text..." {...field("title")}/></label>
          <label>{priceLabel} <em>*</em><input required type="number" min="0" step="0.01" placeholder="Placeholder text..." {...field("price")}/></label>
          <CityMetroFields idPrefix="listing" cities={cities} city={data.city} metro={subway} cityRequired
            onCityChange={value => { setData(current => ({ ...current, city: value })); setSubway(""); }}
            onMetroChange={setSubway}/>
          <div><label htmlFor="listing-store">Mağaza</label><CustomSelect id="listing-store" name="store" label="Mağaza" value={data.store} onChange={value => setData(current => ({...current, store:value}))} disabled={storesLoading} options={storeOptions}/>{storesError&&<p role="alert">{storesError} <button type="button" onClick={()=>setStoresAttempt(value=>value+1)}>Yenidən cəhd et</button></p>}</div>
          {isLost && <>
            <label>İtmə vaxtı <em>*</em><input required type="datetime-local" {...field("lostAt")}/></label>
            <label>Təxmini vaxt <em>*</em><input required type="datetime-local" {...field("approximateAt")}/></label>
          </>}
          <label className={styles.full}>{isLost ? "İtkin haqqında məlumat" : "Elan haqqında məlumat"} <em>*</em><div className={styles.textarea}><textarea required maxLength={200} placeholder="Ətraflı məlumat əlavə edin" {...field("description")}/><span>{data.description.length}/200</span></div></label>
        </div>
          {isLost && <div className={styles.reward}>
            <Gift className={styles.rewardIcon} size={44}/>
            <div className={styles.rewardBody}><div className={styles.rewardHeading}><strong>Tapan şəxsə mükafat verilir</strong><button type="button" role="switch" aria-checked={rewardEnabled} aria-label="Tapan şəxsə mükafat verilir" className={`${styles.switch} ${rewardEnabled ? styles.switchOn : ""}`} onClick={() => setRewardEnabled(current => !current)}><span/></button></div>
              <p>Bu seçimi aktivləşdirdiyiniz halda mükafat məbləğini qeyd edə bilərsiniz.</p>
              <label>Mükafat məbləği (AZN)<input type="number" min="0.01" step="0.01" required={rewardEnabled} disabled={!rewardEnabled} placeholder="Məsələn: 300" {...field("reward")}/></label>
            </div>
          </div>}
        </section>
        {data.category&&<section className={styles.panel}><h2>Əlavə xüsusiyyətlər</h2><div className={styles.fields}>
          {initialListing ? <>
            {editableFields.map(option => <label key={option.id}>{option.title}<input
              value={editFields.find(field => field.field_id === option.id)?.value ?? ""} onChange={event => {
                const value = event.target.value;
                setEditFields(current => [...current.filter(field => field.field_id !== option.id), { field_id: option.id, value }]);
              }}/></label>)}
            {fieldError && <p role="alert">{fieldError} <button type="button" onClick={() => { setFieldError(""); setFieldAttempt(current => current + 1); }}>Yenidən cəhd et</button></p>}
          </> : <>
          <label>Rəng<input maxLength={100} placeholder="Məsələn: Qara" value={extraFields.color} onChange={event=>setExtraFields(current=>({...current,color:event.target.value}))}/></label>
          <label>Əməliyyat sistemi<input maxLength={100} placeholder="Məsələn: iOS 17" value={extraFields.system} onChange={event=>setExtraFields(current=>({...current,system:event.target.value}))}/></label>
          </>}
        </div></section>}
        <section className={styles.panel}><h2>Şəkillər</h2><p className={styles.subtitle}>Məhsulunuzu daha yaxşı təqdim etmək üçün aydın və keyfiyyətli şəkillər əlavə edin.</p>
          <label className={styles.upload} onDragOver={event => event.preventDefault()} onDrop={event => {event.preventDefault();addPhotos(event.dataTransfer.files);}}><UploadCloud size={31}/><strong>Şəkil əlavə edin</strong><span>JPG, PNG formatında, maksimum 5 MB<br/>Minimum 1 şəkil əlavə olunur</span><input ref={inputRef} type="file" accept="image/jpeg,image/png" multiple onChange={event => {addPhotos(event.target.files);event.target.value="";}}/></label>
          <h3>Əlavə edilən şəkillər <span>({photos.length}/20)</span></h3><div className={styles.photos}>{photos.length ? photos.map(photo => <div className={styles.photo} key={photo.id}><button type="button" aria-label="Ön şəkil seç" className={cover === photo.id ? styles.cover : ""} onClick={() => setCover(photo.id)}><img src={photo.url} alt={photo.name}/>{cover === photo.id && <span>Ön şəkil</span>}</button><button type="button" className={styles.remove} aria-label="Şəkli sil" onClick={() => removePhoto(photo)}><Trash2 size={15}/></button></div>) : <p>Şəkil əlavə edildikdən sonra burada görünəcək</p>}</div>
          <div className={styles.info}><Info size={17}/>İpucu: Elanınıza ön şəkil seçmək üçün şəklin üzərinə klikləyin.</div>
        </section>
        <section className={styles.panel}><h2>Məhsul və ya xidmət üçün məkan təyin edin</h2><AddressPicker address={data.address} coordinates={coordinates} required={!initialListing} onChange={(address,point)=>{setData(current=>({...current,address}));setCoordinates(point);}}/></section>
        {variant === "offer" && <section className={styles.panel}><h2>İş saatları</h2><label className={styles.radio}><input type="radio" name="hours" checked={sameHours} onChange={() => setSameHours(true)}/>Hər gün eyni saatlarda</label><label className={styles.radio}><input type="radio" name="hours" checked={!sameHours} onChange={() => setSameHours(false)}/>Fərqli iş qrafiki</label>
          {(sameHours ? hours.slice(0,1) : hours).map(row => <div className={styles.hours} key={row.day}><strong>{sameHours ? "Hər gün" : row.day}</strong><input aria-label={`${row.day} açılış`} type="time" value={row.start} onChange={event => setHours(current => current.map(item => sameHours || item.day === row.day ? {...item,start:event.target.value} : item))}/><span>–</span><input aria-label={`${row.day} bağlanış`} type="time" value={row.end} onChange={event => setHours(current => current.map(item => sameHours || item.day === row.day ? {...item,end:event.target.value} : item))}/>{!sameHours && <button type="button" aria-label={`${row.day} sil`} onClick={() => setHours(current => current.filter(item => item.day !== row.day))}><Trash2 size={17}/></button>}</div>)}
          {!sameHours && <button type="button" className={styles.addDay} disabled={hours.length === 7} onClick={() => {const day = days.find(day => !hours.some(row => row.day === day));if(day)setHours(current => [...current,{day,start:"09:00",end:"18:00"}]);}}><Plus size={17}/>Gün əlavə et</button>}
        </section>}
        <section className={styles.panel}><h2>Əlaqə məlumatlarınız</h2><div className={styles.fields}>
          <label>Ad <em>*</em><input required autoComplete="given-name" placeholder="Adınızı yazın" {...field("first")}/></label><label>Soyad <em>*</em><input required autoComplete="family-name" placeholder="Soyadınızı yazın" {...field("last")}/></label>
          <label>E-mail <em>*</em><input required type="email" autoComplete="email" placeholder="E-mail ünvanınızı yazın" {...field("email")}/></label><label>Mobil nömrə <em>*</em><div className={styles.phone}><span>🇦🇿</span><strong>+994</strong><input required type="tel" autoComplete="tel-national" pattern="[0-9 ()-]{9,16}" placeholder="(050) 000-00-00" {...field("phone")}/></div></label>
          {!loggedIn && (["password","confirm"] as const).map(key => <label key={key}>{key === "password" ? "Şifrə" : "Şifrənin təkrarı"} <em>*</em><div className={styles.password}><input required minLength={8} autoComplete="new-password" type={visible[key] ? "text" : "password"} placeholder={key === "password" ? "Şifrənizi yazın" : "Şifrənizi təkrarlayın"} {...field(key)}/><button type="button" aria-label="Şifrəni göstər/gizlət" onClick={() => setVisible(current => ({...current,[key]:!current[key]}))}>{visible[key] ? <EyeOff size={20}/> : <Eye size={20}/>}</button></div></label>)}
        </div><div className={styles.info}><Info size={17}/>Gizliliyinizi qoruyuruq. Məlumatlarınızı üçüncü şəxslərlə paylaşmırıq.</div>{error && <p className={styles.error} role={initialListing ? undefined : "alert"}>{error}</p>}{notice && <p className={styles.info} role="status">{notice}</p>}<button className={styles.submit} type="submit" disabled={!traceId || submitting}>{submitting ? "Göndərilir…" : initialListing ? "Dəyişiklikləri saxla" : "Elanı yerləşdir"} <ArrowRight size={21}/></button></section>
      </form>
      <button ref={previewTrigger} type="button" className={styles.previewTrigger} aria-label="Elanın önbaxışını aç" aria-expanded={previewOpen} aria-controls="listing-mobile-preview" onClick={() => { editorScroll.current = window.scrollY; setPreviewOpen(true); }}><Eye size={25}/></button>
      <div className={styles.mobilePublish} inert={previewOpen}><button type="submit" form="listing-editor-form" disabled={!traceId || submitting}>{initialListing ? "Dəyişiklikləri saxla" : "Elanı yerləşdir"}<ArrowRight size={19}/></button></div>
      <aside ref={previewRef} id="listing-mobile-preview" className={`${styles.preview} ${previewOpen ? styles.previewOpen : ""}`} role={mobileViewport ? "dialog" : undefined} aria-modal={mobileViewport && previewOpen ? true : undefined} aria-label="Elanın önbaxışı" inert={mobileViewport && !previewOpen}><header className={styles.mobilePreviewHeader}><button ref={previewBack} type="button" onClick={closePreview} aria-label="Redaktəyə qayıt"><ArrowLeft size={20}/></button><strong>Elanınız belə görünəcək</strong></header><h2>Elanınız belə görünəcək</h2><div className={styles.previewCard}><nav>Ana səhifə <ChevronRight size={15}/>{categoryLabel || "Kateqoriya"}<ChevronRight size={15}/>Elan</nav><div className={styles.previewTitle}><h3>{data.title || "Elanın adı burada görünəcək"}</h3><MoreHorizontal size={23}/></div><div className={styles.previewGrid}><div><div className={styles.previewImage}>{image ? <img src={image} alt={data.title || "Elanın ön şəkli"}/> : <><ImageIcon size={62}/><strong>Şəkil əlavə edilməyib</strong></>}</div><div className={styles.facts}>{[[priceLabel,`${data.price || 0} ₼`],["Kateqoriya",categoryLabel || "Seçin"],["Tarix",date],["Elan nömrəsi","—"]].map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className={styles.description}><h4>{isLost ? "İtkin haqqında məlumat" : "Elanın təsviri"}</h4>{isLost && rewardEnabled && data.reward && <div className={styles.rewardPreview}><Gift size={17}/>{data.reward} ₼ mükafat</div>}<p>{data.description || "Elan haqqında daxil etdiyiniz məlumat burada görünəcək."}</p><span>Daha ətraflı →</span></div><div className={styles.stats}><span><Eye size={12}/>Baxış: 0</span><span>ID: —</span><span>Saxla</span><span>24 saat qalır</span></div></div><div className={styles.seller}><strong className={styles.price}>{data.price || 0} ₼</strong><div className={styles.owner}><span className={styles.avatar}/><div><small>Elan sahibi</small><strong>{[data.first,data.last].filter(Boolean).join(" ") || "İstifadəçi"}</strong><small className={styles.green}>● Onlayndır</small></div></div><p className={styles.green}><CircleCheck size={13}/>Aktivdir</p><div className={styles.previewActions}><span>İzlə</span><span className={styles.green}><Phone size={13}/>+994 {data.phone || "50 000 00 00"}</span><span>Mesaj yaz</span></div><div className={styles.miniPanel}><strong>Ünvan</strong><span className={styles.blue}>Xəritədə göstər →</span><div className={styles.miniMap}><MapPin size={31}/>{data.address && <small>{data.address}</small>}</div></div><div className={styles.safety}><ShieldCheck size={26}/><div><strong>Təhlükəsiz alış-veriş üçün məsləhətlər</strong><p>Nağd ödəniş edərkən diqqətli olun.</p><span>Ətraflı oxu →</span></div></div></div></div></div><footer className={styles.mobilePreviewFooter}><button type="button" onClick={closePreview}>Redaktəyə qayıt</button><button type="button" disabled={!traceId || submitting} onClick={publishPreview}>{initialListing ? "Yadda saxla" : "Elanı yerləşdir"}<ArrowRight size={17}/></button></footer></aside>
    </div>
  </div></div>;
}
