"use client";

import { ImagePicker } from "@/features/uploads/image-picker";
import { PublicPreview } from "@/components/public-preview";
import { ScheduleEditor } from "./schedule-editor";
import { overlappingDays, type Schedule } from "./business-schedule";
import { BusinessProfile } from "./business-profile";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, refreshSession } from "@/features/auth/session";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { BusinessLanding } from "./business-landing";
import { businessSelectionHref, planName, type BusinessSelection } from "./business-landing-selection";
import { CustomSelect } from "@/components/custom-select";
import { socialLink } from "./social-links";
import { BusinessTextFields } from "./business-text-fields";
import { EditorPreview } from "@/components/editor-preview";
import { ArrowLeft, ArrowRight, ImageIcon, Trash2, X } from "lucide-react";
import { businessPlanLook, enabledFeatures, planPrice } from "./business-plans";
import { BusinessPackageIcon } from "./business-package-icon";
import { featureLabel, formatAzn, packageFeature, packageGalleryLimit, type PaymentRequest } from "@/features/payments/api";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { PaymentFlow } from "@/features/payments/payment-flow";
import { ReorderButtons, useDragReorder } from "@/features/uploads/use-drag-reorder";
import { useBusinessOptions } from "./use-business-options";
import { useOwnershipFormOptions } from "./use-ownership-form-options";
import { checkBusinessSubdomain } from "./check-subdomain";
import { profileTemplate, businessMenuLabels, maxBusinessTraceFiles, subdomainPattern } from "./create-fields";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { CityMetroFields } from "@/features/listings/city-metro-fields";
import { AddressPicker, type Coordinates } from "@/features/listings/address-picker";
import { uploadImage } from "@/features/uploads/upload-image";
import { maxTempImageBytes } from "@/features/uploads/image-file-name";
import editor from "@/components/editor-layout.module.css";
import styles from "./business-editor.module.css";
import { BusinessConfigPreview } from "./business-config-preview";
import { businessDays, businessPhoneNumber } from "./business-contact";

type Picture = { id: string; url: string; name: string; file?: File; uploadedName?: string };

const reviewLabel = "Məlumatları yoxla";

export function BusinessEditorEntry({ children, ...selection }: BusinessSelection & { children: React.ReactNode }) {
  const { customer, loading, error } = useSession();
  const next = businessSelectionHref(selection.initialPlan, selection.initialPeriod, true);
  useEffect(() => {
    if (!loading && !error && !customer) openLoginModal({ next });
  }, [customer, loading, error, next]);
  if (loading) return <LoadingSpinner label="Hesab yoxlanılır"/>;
  if (!customer && error) return <p className={styles.message} role="alert">{error} <button type="button" onClick={() => void refreshSession()}>Yenidən cəhd et</button></p>;
  if (!customer) return <BusinessLanding {...selection}>{children}</BusinessLanding>;
  return <BusinessEditor key={customer.id} {...selection}/>;
}

export function BusinessEditor({ initialPlan, initialPeriod }: BusinessSelection) {
  const router = useRouter();
  const options = useOwnershipFormOptions();
  const categories = options.data?.categories.map(({ id, title }) => ({ value: String(id), label: title })) ?? [];
  const cities = useBusinessOptions("cities");
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace();
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [planId, setPlanId] = useState(initialPlan);
  const [changingPlan, setChangingPlan] = useState(false);
  const [period, setPeriod] = useState(initialPeriod);
  const [data, setData] = useState({ category: "", city: "", subway: "", name: "", slogan: "", about: "", phone: "", subdomain: "", address: "", instagram: "" });
  const [template, setTemplate] = useState("");
  const [menuLinks, setMenuLinks] = useState<string[]>(Object.keys(businessMenuLabels));
  const [domainStatus, setDomainStatus] = useState<{ name: string; message: string; available?: boolean }>();
  const [alternatives, setAlternatives] = useState<{ name: string; choices: string[] }>();
  const subdomain = data.subdomain.trim().toLowerCase();
  useEffect(() => {
    if (!subdomainPattern.test(subdomain)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void checkBusinessSubdomain(subdomain, controller.signal).then(result => {
        if (controller.signal.aborted) return;
        setDomainStatus({ name: subdomain, ...result });
        if (result.available) return;
        const candidates = ["az", "01"].map(suffix => subdomain.slice(0, 28) + suffix).filter(name => name !== subdomain);
        void Promise.all(candidates.map(async name => {
          const check = await checkBusinessSubdomain(name, controller.signal).catch(() => null);
          return check?.available ? [name] : [];
        })).then(choices => {
          if (!controller.signal.aborted) setAlternatives({ name: subdomain, choices: choices.flat() });
        });
      }).catch(error => {
        if (!controller.signal.aborted) setDomainStatus({ name: subdomain, message: error.message });
      });
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [subdomain]);
  const selectedTemplate = template || options.data?.templates[0] || "";
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [pictures, setPictures] = useState<{ logo: Picture[]; cover: Picture[]; gallery: Picture[] }>({ logo: [], cover: [], gallery: [] });
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [schedule, setSchedule] = useState<Schedule>({ timezone: "Asia/Baku" });
  const workDays = (options.data?.week_days ?? []).filter(day => selectedDays.includes(day.id));
  const phone = businessPhoneNumber(data.phone);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<{ text: string } | null>(null);
  function reportError(text: string) {
    setMessage(text);
    setToast({ text });
  }
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 9000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const loadError = traceError || options.error || cities.error;
  useEffect(() => { if (loadError) setToast({ text: loadError }); }, [loadError]);

  const urls = useRef(new Set<string>());
  useEffect(() => { const current = urls.current; return () => current.forEach(url => URL.revokeObjectURL(url)); }, []);
  // Packages come from the API: prices per period, features (own + inherited from the parent packages), notice
  const packages = useBusinessPackages();
  const plans = packages.plans;
  const chosenPlan = plans.find(item => item.slug === planId);
  const activePeriod = period;
  const price = planPrice(chosenPlan, activePeriod);
  const periods = [...new Set(plans.flatMap(item => item.prices.map(entry => entry.days)))].sort((a, b) => a - b);
  const allowSocials = packageFeature(chosenPlan, "social_links")?.value === "1";
  // Gallery limit is the rule of the chosen package (its `gallery` feature), not a fixed number
  const planGalleryLimit = packageGalleryLimit(chosenPlan);
  const [paying, setPaying] = useState(false);
  const createdId = useRef(0);
  const galleryLimit = Math.min(planGalleryLimit, maxBusinessTraceFiles - 1 - pictures.cover.length);
  const field = (key: keyof typeof data) => ({value:data[key],onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setData(current => ({...current,[key]:event.target.value}))});
  function selectPlan(slug: string, days: number) {
    const next = plans.find(item => item.slug === slug);
    if (submitLock.current || !next || !planPrice(next, days)) return;
    const limit = packageGalleryLimit(next);
    if (pictures.gallery.length > limit) {
      reportError(`Bu paketdə maksimum ${limit} şəkil ola bilər. Əvvəlcə qalereyadan ${pictures.gallery.length - limit} şəkil silin.`);
      return;
    }
    setPlanId(slug);
    setPeriod(days);
    setMessage("");
    setToast(null);
    window.history.replaceState(null, "", businessSelectionHref(slug, days, true));
  }
  function upload(kind:keyof typeof pictures, files:FileList|null) {
    if(!files) return;
    const added:Picture[] = [];let error = "";
    const limit = kind === "gallery" ? galleryLimit - pictures.gallery.length : 1;
    if (kind === "cover" && pictures.gallery.length + 2 > maxBusinessTraceFiles) {
      setMessage("Örtük şəkli əlavə etmək üçün qalereyadan bir şəkil silin.");
      return;
    }
    for(const file of Array.from(files)) {
      if(!["image/jpeg","image/png"].includes(file.type) || file.size < 3 * 1024 || file.size > maxTempImageBytes) { error = "3 KB–10 MB ölçüdə JPG və ya PNG şəkil seçin.";continue; }
      if(added.length >= limit) {error = `Maksimum ${kind === "gallery" ? galleryLimit : 1} şəkil seçə bilərsiniz.`;break;}
      const url=URL.createObjectURL(file);urls.current.add(url);added.push({id:crypto.randomUUID(),url,name:file.name,file});
    }
    if(added.length) { if(kind !== "gallery") pictures[kind].forEach(picture => {URL.revokeObjectURL(picture.url);urls.current.delete(picture.url);});setPictures(current => ({...current,[kind]:kind === "gallery" ? [...current.gallery,...added] : added})); }
    if (error) reportError(error);
    else setMessage("");
  }
  /** Dragging a gallery picture changes only its index in the array; `images` of the payload is sent in this order */
  const galleryOrder = useDragReorder(pictures.gallery, next => setPictures(current => ({ ...current, gallery: next })), submitting);
  function remove(kind:keyof typeof pictures,picture:Picture) {URL.revokeObjectURL(picture.url);urls.current.delete(picture.url);setPictures(current => ({...current,[kind]:current[kind].filter(item=>item.id!==picture.id)}));}
  /** Checks of the form which need no request; the values the create request sends, or null (the error is shown) */
  function checkedFields() {
    if (!traceId) { reportError("Yükləmə sessiyasının hazırlanmasını gözləyin və ya yenidən cəhd edin."); return null; }
    if (!chosenPlan || !planPrice(chosenPlan, activePeriod)) { reportError("Paket və müddət seçin."); return null; }
    if (!pictures.logo.length || !pictures.gallery.length) {
      reportError("Biznes loqosu və ən azı bir qalereya şəkli əlavə edin.");
      return null;
    }
    if (pictures.gallery.length > planGalleryLimit) {
      reportError(`Seçilmiş paketdə maksimum ${planGalleryLimit} qalereya şəkli ola bilər. ${pictures.gallery.length - planGalleryLimit} şəkli silin. Qalan şəkillər ekrandakı sıra ilə saxlanacaq.`);
      return null;
    }
    if (pictures.logo.length + pictures.cover.length + pictures.gallery.length > maxBusinessTraceFiles) {
      reportError(`Bir yükləmə sessiyasında maksimum ${maxBusinessTraceFiles} şəkil ola bilər.`);
      return null;
    }
    if (!subdomainPattern.test(subdomain)) { reportError("Düzgün subdomen daxil edin."); return null; }
    if (!data.name.trim() || !data.slogan.trim() || !data.about.trim()) {
      reportError("Biznes adı, sloqan və fəaliyyət barədə məlumatı daxil edin.");
      return null;
    }

    if (allowSocials && data.instagram.trim() && !socialLink("instagram", data.instagram)) {
      reportError("Instagram istifadəçi adını və ya profil keçidini yoxlayın.");
      return null;
    }
    const categoryId = Number(data.category);
    if (!categories.some(option => option.value === data.category)) { reportError("Kateqoriya seçin."); return null; }
    if (!options.data?.templates.includes(selectedTemplate)) { reportError("Biznes şablonunu seçin."); return null; }
    const weekDays = businessDays(workDays.map(day => day.id));
    if (!weekDays.length) { reportError("Ən azı bir iş günü seçin."); return null; }
    const mobile = phone;
    if (!mobile) { reportError("Əsas telefon nömrəsini yoxlayın."); return null; }
    return { categoryId, weekDays, mobile, plan: chosenPlan, days: activePeriod, menu: options.data.menu_links.filter(section => menuLinks.includes(section)) };
  }

  // Review first. No upload or business creation until the user confirms the notice.
  function submit(event:FormEvent) {
    event.preventDefault();
    if (submitLock.current || !checkedFields()) return;
    setToast(null); setMessage("");
    setPaying(true);
  }

  /**
   * "Biznesi yarat" in the confirmation dialog: the pictures are uploaded and the business is created with the chosen package;
   * the payment is then started for the new business (the amount and the period are read by the server).
   */
  async function createBusiness(): Promise<PaymentRequest> {
    const fields = checkedFields();
    if (!fields || !traceId) throw new Error("Formanı yoxlayın.");
    if (createdId.current) return { purpose: "business_package", ownership_id: createdId.current, package_id: fields.plan.id, days: fields.days };
    submitLock.current = true; setSubmitting(true); setToast(null); setMessage("");
    try {
      const domain = await checkBusinessSubdomain(subdomain);
      setDomainStatus({ name: subdomain, ...domain });
      if (!domain.available) throw new Error(domain.message || "Subdomen artıq istifadə olunur.");
      const uploaded: Record<keyof typeof pictures, string[]> = { logo: [], cover: [], gallery: [] };
      const entries = (["logo", "cover", "gallery"] as const).flatMap(kind => pictures[kind].map(picture => ({kind,picture})));
      for (const [index, {kind,picture}] of entries.entries()) {
        let name = picture.uploadedName;
        if (!name) {
          if (!picture.file) throw new Error("Şəkli yenidən seçin.");
          setMessage(`Şəkillər yüklənir: ${index+1}/${entries.length}`);
          try {
            name = await uploadImage(traceId, picture.file);
          } catch (error) {
            const reason = error instanceof Error ? error.message : "Şəkil yüklənmədi.";
            throw new Error(`${picture.name}: ${reason}`);
          }
          setPictures(current => ({...current, [kind]: current[kind].map(item => item.id === picture.id ? {...item, uploadedName: name} : item)}));
        }
        uploaded[kind].push(name);
      }
      setMessage("Biznes göndərilir…");
      const response = await fetch("/api/my/ownerships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.name.trim(),
          mobile_number: fields.mobile,
          subdomain,
          active_menu_links: fields.menu,
          slogan: data.slogan.trim(),
          category_id: fields.categoryId,
          ...(data.city ? { city_id: Number(data.city) } : {}),
          subway_id: data.city === "1" && data.subway ? Number(data.subway) : null,
          description: data.about.trim(),
          work_days: fields.weekDays,
          template: selectedTemplate,
          social_instagram: allowSocials ? data.instagram.trim() || null : null,
          // Address and the map point (optional): chosen by the address search or a click on the map
          address: data.address.trim() || null,
          ...(coordinates ? { latitude: Number(coordinates.latitude.toFixed(7)), longitude: Number(coordinates.longitude.toFixed(7)) } : {}),
          trace_id: traceId,
          main_image: uploaded.logo[0],
          ...(uploaded.cover[0] ? { cover_image: uploaded.cover[0] } : {}),
          // Gallery in the order the pictures stand on the form (they can be dragged to another place)
          images: uploaded.gallery,
          package_id: fields.plan.id,
        }),
      });
      const payload = await response.json();
      if (!response.ok || payload.success !== true) {
        const errors = payload.errors && typeof payload.errors === "object" ? [...new Set(Object.values(payload.errors).flat().filter(item => typeof item === "string"))].join(" ") : "";
        throw new Error(errors || payload.message || "Biznes yaradılmadı.");
      }
      // From here the business exists: a failed payment never creates it twice, it can be paid from "Bizneslərim"
      createdId.current = Number.isInteger(payload.data?.id) ? payload.data.id : -1;
      if (createdId.current < 1) throw new Error("Biznes yaradıldı. Paketin ödənişini “Bizneslərim” bölməsindən edə bilərsiniz.");
      setMessage("Biznes yaradıldı, ödənişə keçilir…");
      return { purpose: "business_package", ownership_id: createdId.current, package_id: fields.plan.id, days: fields.days };
    } catch (error) {
      if (!createdId.current) { submitLock.current = false; setSubmitting(false); }
      reportError(error instanceof Error ? error.message : "Biznes yaradılmadı.");
      throw error;
    }
  }

  /** The payment modals were closed: a created business is in "Bizneslərim" (paid or waiting for the payment) */
  function closePayment() {
    setPaying(false);
    if (createdId.current) { router.replace("/account/businesses"); router.refresh(); }
  }
  function uploadBox(kind: keyof typeof pictures, title: string) {
    return <ImagePicker title={title} multiple={kind === "gallery"}
      hint={kind === "logo" ? "500 × 500 px · JPG, PNG" : "JPG və ya PNG · 3 KB–10 MB"}
      onSelect={files => upload(kind, files)} />;
  }
  const logo=pictures.logo[0]?.url,cover=pictures.cover[0]?.url;
  return <div className={`${styles.page} ${editor.editor}`} data-business-editor><div className="page-shell"><div className={editor.heading}><Link href={businessSelectionHref(planId, period)} aria-label="Paketlərə qayıt"><ArrowLeft size={23}/></Link><h1>Yeni biznes yarat</h1></div>
    {toast && <div className={styles.toast}><span role="alert">{toast.text}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setToast(null)}><X size={18}/></button>
    </div>}
    <div className={`${styles.layout} ${styles.creation}`}>
      <section className={`${styles.panel} ${styles.summary}`} aria-label="Seçilmiş paket">
        {packages.loading ? <LoadingSpinner label="Paketlər yüklənir"/> : packages.error ? (
          <p role="alert">{packages.error} <button type="button" onClick={packages.retry}>Yenidən cəhd et</button></p>
        ) : <>
          <div className={styles.summaryRow}>
            {chosenPlan && price ? <>
              <span className={styles.planIcon}><BusinessPackageIcon tier={businessPlanLook(chosenPlan).tier} size={22}/></span>
              <div aria-live="polite"><strong>{planName(chosenPlan)} · {period} gün</strong><span>{formatAzn(price)} ₼</span></div>
            </> : <strong role="alert">Paket və ya müddət artıq mövcud deyil.</strong>}
            <button type="button" aria-expanded={changingPlan} aria-controls="business-package-options"
              disabled={submitting} onClick={() => setChangingPlan(open => !open)}>{changingPlan ? "Bağla" : "Dəyiş"}</button>
          </div>
          <div id="business-package-options" className={styles.choices} data-open={changingPlan}>
            <h2>Paket seçimi</h2>
            <div className={styles.packageOptions} role="group" aria-label="Paket müddəti">
              {periods.map(days => <button type="button" key={days} aria-pressed={days === period}
                disabled={submitting || !planPrice(chosenPlan, days)}
                onClick={() => selectPlan(planId, days)}>{days} gün</button>)}
            </div>
            <div className={`${styles.packageOptions} ${styles.plans}`} role="group" aria-label="Biznes paketi">
              {plans.map(item => {
                const days = planPrice(item, period) ? period : item.prices[0]?.days;
                const amount = planPrice(item, days);
                return <button type="button" key={item.id} disabled={submitting || !amount} aria-pressed={item.slug === planId && days === period}
                  onClick={() => selectPlan(item.slug, days)}>
                  <BusinessPackageIcon tier={businessPlanLook(item).tier} size={18}/>
                  {planName(item)}
                  {amount && <span>{days} gün · {formatAzn(amount)} ₼</span>}
                </button>;
              })}
            </div>
            {chosenPlan && price && <div className={styles.included}>
              <h3>{planName(chosenPlan)} paketinə daxildir</h3>
              <ul>{enabledFeatures(chosenPlan).map(feature => <li key={feature.key}>
                {feature.key === "listings" ? feature.value + " aktiv elan" :
                  feature.key === "gallery" ? feature.value + " qalereya şəkli" : featureLabel(feature)}
              </li>)}</ul>
              {chosenPlan.notice && <p>{chosenPlan.notice}</p>}
            </div>}
          </div>
        </>}
      </section>
      <form id="business-editor-form" className={`${styles.panel} ${styles.form} ${editor.form}`} onSubmit={submit} inert={submitting}><h2>Biznes məlumatları</h2>
        <div className={styles.selectField}><label htmlFor="business-category">Kateqoriya <em>*</em></label><CustomSelect id="business-category" label="Kateqoriya" required value={data.category} onChange={value=>setData(current=>({...current,category:value}))} disabled={options.loading || !!options.error} loading={options.loading} options={categories}/>{options.error&&<p role="alert">{options.error} <button type="button" onClick={options.retry}>Yenidən cəhd et</button></p>}</div>
        <CityMetroFields idPrefix="business" className={styles.selectField} cities={cities} city={data.city} metro={data.subway} autoOpenMetro
          onCityChange={value => setData(current => ({ ...current, city: value, subway: "" }))}
          onMetroChange={value => setData(current => ({ ...current, subway: value }))}/>
        <BusinessTextFields name={field("name")} slogan={field("slogan")} about={field("about")}/>
        <div className={styles.selectField}>
          <label htmlFor="business-template">Biznes şablonu <em>*</em></label>
          <CustomSelect id="business-template" label="Biznes şablonu" value={selectedTemplate} onChange={setTemplate} required
            disabled={options.loading || !!options.error} loading={options.loading}
            options={options.data?.templates.map(value => ({ value, label: profileTemplate(value).title })) ?? []}/>
        </div>
        {!!options.data?.menu_links.length && <fieldset className={styles.menuOptions}>
          <legend>Biznes səhifəsinin bölmələri</legend>
          {Object.entries(businessMenuLabels).filter(([key]) => options.data?.menu_links.includes(key)).map(([key, label]) => (
            <label key={key}><input type="checkbox" checked={menuLinks.includes(key)} onChange={event => {
              const checked = event.target.checked;
              setMenuLinks(current => checked ? [...current, key] : current.filter(item => item !== key));
            }}/>{label}</label>
          ))}
        </fieldset>}
        <h3>Vizual materiallar</h3><div className={styles.uploadSection}><strong>Biznes loqosu <em>*</em></strong><div className={styles.logoUpload}><div className={styles.logoSample}>{logo?<img src={logo} alt="Biznes loqosu"/>:<ImageIcon size={28}/>}</div>{uploadBox("logo","Loqo yüklə")}</div></div>
        <div className={styles.uploadSection}><strong>Üz qabığı <small>(istəyə bağlı)</small></strong>{uploadBox("cover","Örtük şəkli yüklə")}{cover&&<div className={styles.coverThumb}><img src={cover} alt="Örtük şəkli"/><button type="button" aria-label="Örtük şəklini sil" onClick={()=>remove("cover",pictures.cover[0])}><Trash2 size={15}/></button></div>}</div>
        <div className={styles.uploadSection}><strong>Qalereya şəkilləri <em>*</em><span className={styles.count}>{pictures.gallery.length} / {galleryLimit} şəkil</span></strong>{uploadBox("gallery","Şəkil əlavə et")}<div className={styles.thumbnails}>{pictures.gallery.map((picture,index)=><div key={picture.id} {...galleryOrder.bind(index)}><ReorderButtons reorder={galleryOrder} index={index}/><span className={styles.galleryIndex}>{index + 1}</span><img src={picture.url} alt={picture.name}/><button type="button" aria-label="Qalereya şəklini sil" onClick={()=>remove("gallery",picture)}><Trash2 size={13}/></button></div>)}</div></div>
        <fieldset className={styles.menuOptions}>
          <legend>İş günləri <em>*</em></legend>
          <div className={styles.dayChoices}>
            <button type="button" onClick={() => setSelectedDays((options.data?.week_days ?? []).filter(d => d.id <= 5).map(d => d.id))}>Bazar ertəsi – Cümə</button>
            <button type="button" onClick={() => setSelectedDays((options.data?.week_days ?? []).map(d => d.id))}>Hər gün</button>
            <button type="button" disabled={!selectedDays.length} onClick={() => setSelectedDays([])}>Təmizlə</button>
          </div>
          {options.data?.week_days.map(({ id, name }) => (
            <label key={id}>
              <input type="checkbox" checked={selectedDays.includes(id)} disabled={submitting}
                onChange={event => {
                  const checked = event.target.checked;
                  setSelectedDays(current => checked ? [...current, id] : current.filter(day => day !== id));
                }}/>
              {name}
            </label>
          ))}
        </fieldset>
        {workDays.length > 0 && <div className={styles.workSchedule}>
          <strong>İş saatları</strong>
          <p>İş günləri saxlanır. Saatlar hələlik yalnız önbaxışda görünür.</p>
          <ScheduleEditor days={workDays.map(day => day.id)} value={schedule} onChange={setSchedule}/>
          {overlappingDays(selectedDays, schedule).size > 0 && <p role="alert">İş saatları üst-üstə düşür.</p>}
        </div>}
        {process.env.NODE_ENV === "development" && <BusinessConfigPreview phone={data.phone}/>}
        <h3>Əlaqə məlumatları</h3>
        <label>Əsas telefon <em>*</em>
          <div className={styles.phone}>
            <span>+994</span>
            <input required type="tel" inputMode="tel" autoComplete="tel-national" placeholder="55 123 45 67"
              aria-describedby="business-phone-note" value={data.phone}
              onChange={event => {
                const value = event.target.value;
                setData(current => ({ ...current, phone: businessPhoneNumber(value)?.slice(3) ?? value }));
              }}/>
          </div>
          <small id="business-phone-note">Hazırda yalnız bir telefon nömrəsi yayımlanır.</small>
        </label>
        {chosenPlan && !allowSocials && <small>Instagram üçün sosial keçidləri dəstəkləyən paket seçin. Bu paketdə keçid yayımlanmayacaq.</small>}
        {allowSocials && <label>Instagram <small>(istəyə bağlı)</small><input placeholder="@biznesiniz" {...field("instagram")}/></label>}
        <label>Subdomen <em>*</em> <small>(5–30 simvol, hərf və rəqəmlər)</small>
          <div className={styles.subdomain}><input required minLength={5} maxLength={30} pattern="[a-z0-9]{5,30}" placeholder="biznesiniz"
            value={data.subdomain} onChange={event => { const value = event.target.value.toLowerCase(); setData(current => ({ ...current, subdomain: value })); }}/><span>.axtar.az</span></div>
          {subdomainPattern.test(subdomain) && <small role="status">
            {domainStatus?.name !== subdomain ? "Subdomen yoxlanır…" : domainStatus.available ? "Subdomen boşdur." : domainStatus.message}
          </small>}
        </label>
        {domainStatus?.available === false && alternatives?.name === subdomain && alternatives.choices.length > 0 &&
          <div className={styles.tabs}>Boş ünvanlar {alternatives.choices.map(name =>
            <button key={name} type="button" onClick={() => setData(current => ({...current, subdomain:name}))}>{name}.axtar.az</button>
          )}</div>}
        <section className={styles.addressField} aria-label="Biznesin ünvanı">
          <AddressPicker address={data.address} coordinates={coordinates} inputId="business-address"
            selectedMessage="Ünvan seçildi." onChange={(address, point) => {
              setData(current => ({ ...current, address }));
              setCoordinates(point);
            }}/>
        </section>
        {chosenPlan && price && <div className={styles.reviewInfo}>
          <strong>{planName(chosenPlan)} · {activePeriod} gün · {formatAzn(price)} ₼</strong>
          <p>Növbəti addımda məlumatları yoxlayıb biznesinizi yaradacaqsınız.</p>
          <p>Biznes yoxlanıb təsdiqləndikdən sonra aktivləşir.</p>
        </div>}
        {!traceId && (traceError ? <p className={styles.message} role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p> : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>)}
        {message && <p className={styles.message} role="status">{message}</p>}
        <button type="submit" className={styles.submit} disabled={!traceId || submitting || !price}>
          {submitting ? "Göndərilir…" : reviewLabel}<ArrowRight size={17}/>
        </button>
      </form>
      <EditorPreview className={`${styles.panel} ${styles.preview}`} formId="business-editor-form" title="Biznesiniz belə görünəcək" submitLabel={submitting ? "Göndərilir…" : reviewLabel} submitDisabled={!traceId || submitting || !price}>
        <PublicPreview>
          <BusinessProfile draft preview={false} offers={null} posts={[]} categories={[]} query="" page={1} business={{
            id: 0, status: "active", recommended: false, level: planId,
            title: data.name.trim() || "Biznesin adı", slogan: data.slogan.trim(),
            description: data.about.trim(), template: selectedTemplate, address: data.address.trim(),
            city: data.city ? { id: Number(data.city), title: cities.options.find(city => city.value === data.city)?.label } : null,
            category: data.category ? { id: Number(data.category), title: categories.find(c => c.value === data.category)?.label || "" } : null,
            active_menu_links: options.data?.menu_links.filter(key => menuLinks.includes(key)),
            main_image_full: logo, cover_image_full: cover, images_full: pictures.gallery.map(item => item.url),
            mobile_number: data.phone, subdomain: data.subdomain, ...coordinates,
            socials: allowSocials ? { instagram: data.instagram.trim() } : undefined,
            work_days: workDays.map(day => String(day.id)), work_schedule: { ...schedule, days: Object.fromEntries(
              Object.entries(schedule.days ?? {}).filter(([day]) => selectedDays.includes(Number(day)))
            ) },
          }}/>
        </PublicPreview>
      </EditorPreview>
    </div></div>
    {paying && chosenPlan && planPrice(chosenPlan, activePeriod) && <PaymentFlow
      preview={{ itemTitle: data.name.trim(), serviceTitle: `${planName(chosenPlan)} paketi`, days: activePeriod, amountAzn: planPrice(chosenPlan, activePeriod)!, notice: [chosenPlan.notice, "Biznes yaradıldıqdan sonra paketi dərhal və ya «Bizneslərim» bölməsindən daha sonra ödəyə bilərsiniz."].filter(Boolean).join(" ") }}
      prepare={createBusiness} returnUrl="/account/businesses" onClose={closePayment}/>}
  </div>;
}
