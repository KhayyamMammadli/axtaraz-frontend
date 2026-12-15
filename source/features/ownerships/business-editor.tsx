"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CustomSelect } from "@/components/custom-select";
import { EditorPreview } from "@/components/editor-preview";
import { ArrowLeft, ArrowRight, Check, Headphones, LockKeyhole, ImageIcon, UploadCloud, Trash2, Plus, MapPin, Phone, Eye, Star, ShoppingBag, Gem, Users, Send, X } from "lucide-react";
import { businessPlanLook, planDifferences, planPrice } from "./business-plans";
import { BusinessPackageIcon } from "./business-package-icon";
import { featureLabel, formatAzn, packageFeature, packageGalleryLimit, type PaymentRequest } from "@/features/payments/api";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { PaymentFlow } from "@/features/payments/payment-flow";
import { ReorderButtons, useDragReorder } from "@/features/uploads/use-drag-reorder";
import { useBusinessOptions } from "./use-business-options";
import { useOwnershipFormOptions } from "./use-ownership-form-options";
import { checkBusinessSubdomain } from "./check-subdomain";
import { businessMenuLabels, maxBusinessTraceFiles, subdomainPattern } from "./create-fields";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { CityMetroFields } from "@/features/listings/city-metro-fields";
import { AddressPicker, type Coordinates } from "@/features/listings/address-picker";
import { uploadImage } from "@/features/uploads/upload-image";
import { maxTempImageBytes } from "@/features/uploads/image-file-name";
import styles from "./business-editor.module.css";
const days = ["Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar"];
type Picture = { id: string; url: string; name: string; file?: File; uploadedName?: string };
export function BusinessEditor({ initialPlan, initialPeriod }: { initialPlan: string; initialPeriod: number }) {
  const router = useRouter();
  const options = useOwnershipFormOptions();
  const categories = options.data?.categories.map(({ id, title }) => ({ value: String(id), label: title })) ?? [];
  const cities = useBusinessOptions("cities");
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace();
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [planId, setPlanId] = useState(initialPlan);
  const [viewedPlanId, setViewedPlanId] = useState(initialPlan);
  const [period, setPeriod] = useState(initialPeriod);
  const [data, setData] = useState({ category: "", city: "", subway: "", name: "", slogan: "", about: "", phone: "", subdomain: "", address: "", instagram: "" });
  const [template, setTemplate] = useState("");
  const [menuLinks, setMenuLinks] = useState<string[]>(Object.keys(businessMenuLabels));
  const [domainStatus, setDomainStatus] = useState<{ name: string; message: string; available?: boolean }>();
  const subdomain = data.subdomain.trim().toLowerCase();
  useEffect(() => {
    if (!subdomainPattern.test(subdomain)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void checkBusinessSubdomain(subdomain, controller.signal).then(result => {
        if (!controller.signal.aborted) setDomainStatus({ name: subdomain, ...result });
      }).catch(error => {
        if (!controller.signal.aborted) setDomainStatus({ name: subdomain, message: error.message });
      });
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [subdomain]);
  const selectedTemplate = template || options.data?.templates[0] || "";
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [pictures, setPictures] = useState<{ logo: Picture[]; cover: Picture[]; gallery: Picture[] }>({ logo: [], cover: [], gallery: [] });
  const [phones, setPhones] = useState<{id:string;value:string}[]>([]);
  const [sameHours, setSameHours] = useState(false);
  const [hours, setHours] = useState(days.map((day,i) => ({day,start:i === 5 ? "10:00" : i === 6 ? "12:00" : "09:00",end:i === 5 ? "16:00" : i === 6 ? "17:00" : "18:00"})));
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
  const [tab, setTab] = useState("Haqqımızda");
  const [expandedAbout, setExpandedAbout] = useState(false);
  const urls = useRef(new Set<string>());
  useEffect(() => { const current = urls.current; return () => current.forEach(url => URL.revokeObjectURL(url)); }, []);
  // Packages come from the API: prices per period, features (own + inherited from the parent packages), notice
  const packages = useBusinessPackages();
  const plans = packages.plans;
  const chosenPlan = plans.find(item => item.slug === planId) ?? plans[0];
  const plan = plans.find(item => item.slug === viewedPlanId) ?? chosenPlan;
  const planLook = plan && businessPlanLook(plan);
  const planParent = plans.find(item => item.id === plan?.parent_id);
  const allowSocials = packageFeature(chosenPlan, "social_links")?.value === "1";
  const periods = chosenPlan?.prices.map(price => price.days) ?? [];
  const activePeriod = periods.includes(period) ? period : periods[0] ?? period;
  const topPlan = plans[plans.length - 1];
  // Gallery limit is the rule of the chosen package (its `gallery` feature), not a fixed number
  const planGalleryLimit = packageGalleryLimit(chosenPlan);
  const [paying, setPaying] = useState(false);
  const createdId = useRef(0);
  const galleryLimit = Math.min(planGalleryLimit, maxBusinessTraceFiles - 1 - pictures.cover.length);
  const field = (key: keyof typeof data) => ({value:data[key],onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setData(current => ({...current,[key]:event.target.value}))});
  function selectPlan(id:string) { if (submitLock.current) return; const limit = packageGalleryLimit(plans.find(item => item.slug === id)); if(pictures.gallery.length > limit) { setMessage(`Bu paketdə maksimum ${limit} qalereya şəkli ola bilər. Artıq şəkilləri silin.`); return; } setPlanId(id);setViewedPlanId(id);setMessage(""); }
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
      reportError("Mağaza loqosu və ən azı bir qalereya şəkli əlavə edin.");
      return null;
    }
    if (pictures.gallery.length > planGalleryLimit) {
      reportError(`Seçilmiş paketdə maksimum ${planGalleryLimit} qalereya şəkli ola bilər. Artıq şəkilləri silin.`);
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

    const categoryId = Number(data.category);
    if (!categories.some(option => option.value === data.category)) { reportError("Kateqoriya seçin."); return null; }
    if (!options.data?.templates.includes(selectedTemplate)) { reportError("Biznes şablonunu seçin."); return null; }
    const weekDays = options.data.week_days.filter(day => sameHours || hours.some(row => days[day.id - 1] === row.day)).map(day => day.id);
    if (!weekDays.length) { reportError("Ən azı bir iş günü seçin."); return null; }
    let mobile = data.phone.replace(/\D/g, "");
    if (mobile.startsWith("0")) mobile = mobile.slice(1);
    if (!mobile.startsWith("994")) mobile = `994${mobile}`;
    if (!/^994\d{9}$/.test(mobile)) { reportError("Əsas telefon nömrəsini yoxlayın."); return null; }
    return { categoryId, weekDays, mobile, plan: chosenPlan, days: activePeriod, menu: options.data.menu_links.filter(section => menuLinks.includes(section)) };
  }

  /** "Yoxlamaya göndər": nothing is sent yet, the warning modal of the payment (notice, price, period) opens first */
  function submit(event:FormEvent) {
    event.preventDefault();
    if (submitLock.current || !checkedFields()) return;
    setToast(null); setMessage("");
    setPaying(true);
  }

  /**
   * "Davam et" of the warning modal: the pictures are uploaded and the business is created with the chosen package;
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
  function uploadBox(kind:keyof typeof pictures, title:string) { return <label className={styles.upload} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();upload(kind,event.dataTransfer.files);}}><UploadCloud size={25}/><strong>{title}</strong><small>{kind === "logo" ? "PNG, JPG (500×500px)" : kind === "gallery" ? `Maksimum ${galleryLimit} şəkil yükləyə bilərsiniz` : "və ya sürükləyib buraxın"}</small>{kind === "logo" && <small>və ya sürükləyib buraxın</small>}<input type="file" aria-label={title} accept="image/jpeg,image/png" multiple={kind === "gallery"} onChange={event=>{upload(kind,event.target.files);event.target.value="";}}/></label>; }
  const logo=pictures.logo[0]?.url,cover=pictures.cover[0]?.url;
  return <div className={styles.page} data-business-editor><div className="page-shell"><div className={styles.heading}><Link href="/ownerships/create" aria-label="Paketlərə qayıt"><ArrowLeft size={23}/></Link><h1>Yeni biznes yarat</h1></div>
    {toast && <div className={styles.toast}><span role="alert">{toast.text}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setToast(null)}><X size={18}/></button>
    </div>}
    <div className={styles.layout}>
      <aside className={`${styles.panel} ${styles.packages}`}><h2>1. Paket seçimi</h2><p>Ehtiyacınıza ən uyğun paketi seçərək başlayın.</p><div className={styles.planTabs}>{plans.map(item=><button type="button" key={item.id} aria-pressed={item.id===plan?.id} className={item.id===plan?.id?styles.active:""} onClick={()=>setViewedPlanId(item.slug)}>{item.title}</button>)}</div>
        {packages.loading ? <LoadingSpinner label="Paketlər yüklənir"/> : packages.error ? <p className={styles.message} role="alert">{packages.error} <button type="button" onClick={packages.retry}>Yenidən cəhd et</button></p> : null}
        {plan && planLook && <div className={styles.planCard} style={{"--plan-color":planLook.color} as React.CSSProperties}><div className={styles.planHead}><BusinessPackageIcon tier={planLook.tier}/><div><h3>{plan.title}</h3><strong>{planPrice(plan, activePeriod) ? `${formatAzn(planPrice(plan, activePeriod)!)} AZN` : "—"}<small>/ {activePeriod} gün</small></strong></div></div><ul>{planParent&&<li><Check size={15}/>{planParent.title} paketinin imkanları</li>}{planDifferences(plan, planParent).map(feature=><li key={feature.feature_id}><Check size={15}/>{featureLabel(feature)}</li>)}</ul><button type="button" className={styles.chosen} aria-pressed={chosenPlan?.id === plan.id} disabled={!planPrice(plan, activePeriod)} onClick={() => selectPlan(plan.slug)}>{chosenPlan?.id === plan.id ? <>Seçildi <Check size={17}/></> : "Seç"}</button></div>}
        <div className={styles.periods}>{periods.map(value=><button type="button" key={value} aria-pressed={activePeriod===value} className={activePeriod===value?styles.active:""} onClick={()=>setPeriod(value)}>{value} gün{value===activePeriod&&<span>seçili</span>}</button>)}</div>
        <div className={styles.secure}><LockKeyhole size={13}/>Ödəniş təhlükəsizdir və məlumatlarınız qorunur.</div><a href="https://axtar.az/contact" className={styles.help}><Headphones size={27}/><div><strong>Yardıma ehtiyacınız var?</strong><p>Bizə yazın, sizə kömək edək.</p></div></a>
      </aside>
      <form id="business-editor-form" className={`${styles.panel} ${styles.form}`} onSubmit={submit} inert={submitting}><h2>2. Biznes məlumatlarınızı daxil edin</h2><h3>Ümumi məlumatlar</h3>
        <div className={styles.selectField}><label htmlFor="business-category">Kateqoriya <em>*</em></label><CustomSelect id="business-category" label="Kateqoriya" required value={data.category} onChange={value=>setData(current=>({...current,category:value}))} disabled={options.loading || !!options.error} loading={options.loading} options={categories}/>{options.error&&<p role="alert">{options.error} <button type="button" onClick={options.retry}>Yenidən cəhd et</button></p>}</div>
        <CityMetroFields idPrefix="business" className={styles.selectField} cities={cities} city={data.city} metro={data.subway} autoOpenMetro
          onCityChange={value => setData(current => ({ ...current, city: value, subway: "" }))}
          onMetroChange={value => setData(current => ({ ...current, subway: value }))}/>
        <label>Biznes adı <em>*</em><input required maxLength={100} placeholder="Məs: Modern Home" {...field("name")}/></label>
        <label>Sloqan <em>*</em><span className={styles.count}>{data.slogan.length}/80</span><input required maxLength={80} placeholder="Məs: Eviniz üçün ən yaxşı seçimlər" {...field("slogan")}/></label>
        <label>Haqqımızda <em>*</em><div className={styles.textarea}><textarea required maxLength={1000} placeholder="Biznesiniz haqqında məlumat yazın..." {...field("about")}/><span>{data.about.length}/1000</span></div></label>
        <div className={styles.selectField}>
          <label htmlFor="business-template">Biznes şablonu <em>*</em></label>
          <CustomSelect id="business-template" label="Biznes şablonu" value={selectedTemplate} onChange={setTemplate} required
            disabled={options.loading || !!options.error} loading={options.loading}
            options={options.data?.templates.map((value, index) => ({ value, label: value === "default" ? "Standart" : `Şablon ${index + 1}` })) ?? []}/>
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
        <h3>Vizual materiallar</h3><div className={styles.uploadSection}><strong>Mağaza loqosu <em>*</em></strong><div className={styles.logoUpload}><div className={styles.logoSample}>{logo?<img src={logo} alt="Mağaza loqosu"/>:<ImageIcon size={28}/>}</div>{uploadBox("logo","Loqo yüklə")}</div></div>
        <div className={styles.uploadSection}><strong>Mağazanın örtüyü (cover) <small>(istəyə bağlı)</small></strong>{uploadBox("cover","Örtük şəkli yüklə")}{cover&&<div className={styles.coverThumb}><img src={cover} alt="Örtük şəkli"/><button type="button" aria-label="Örtük şəklini sil" onClick={()=>remove("cover",pictures.cover[0])}><Trash2 size={15}/></button></div>}</div>
        <div className={styles.uploadSection}><strong>Qalereya şəkilləri <em>*</em> <small>(sıranı dəyişmək üçün şəkli sürükləyin)</small><span className={styles.count}>{pictures.gallery.length} / {galleryLimit} şəkil</span></strong>{uploadBox("gallery","Şəkil əlavə et")}<div className={styles.thumbnails}>{pictures.gallery.map((picture,index)=><div key={picture.id} {...galleryOrder.bind(index)}><ReorderButtons reorder={galleryOrder} index={index}/><img src={picture.url} alt={picture.name}/><button type="button" aria-label="Qalereya şəklini sil" onClick={()=>remove("gallery",picture)}><Trash2 size={13}/></button></div>)}</div></div>
        <h3>İş saatları</h3><div className={styles.radioGroup}><label><input type="radio" name="business-hours" checked={sameHours} onChange={()=>{setSameHours(true);if(!hours.length)setHours([{day:days[0],start:"09:00",end:"18:00"}]);}}/>Hər gün eyni saatlarda</label><label><input type="radio" name="business-hours" checked={!sameHours} onChange={()=>setSameHours(false)}/>Fərqli iş qrafiki</label></div>
        {(sameHours?hours.slice(0,1):hours).map(row=><div className={styles.hours} key={row.day}><strong>{sameHours?"Hər gün":row.day}</strong><input type="time" aria-label={`${row.day} açılış`} value={row.start} onChange={event=>setHours(current=>current.map(item=>sameHours||item.day===row.day?{...item,start:event.target.value}:item))}/><span>–</span><input type="time" aria-label={`${row.day} bağlanış`} value={row.end} onChange={event=>setHours(current=>current.map(item=>sameHours||item.day===row.day?{...item,end:event.target.value}:item))}/>{!sameHours&&<button type="button" aria-label={`${row.day} sil`} onClick={()=>setHours(current=>current.filter(item=>item.day!==row.day))}><Trash2 size={15}/></button>}</div>)}
        {!sameHours&&<button type="button" className={styles.add} disabled={hours.length===7} onClick={()=>{const day=days.find(day=>!hours.some(item=>item.day===day));if(day)setHours(current=>[...current,{day,start:"09:00",end:"18:00"}]);}}><Plus size={15}/>Gün əlavə et</button>}
        <h3>Əlaqə məlumatları</h3><label>Əsas telefon <em>*</em><div className={styles.phone}><span>+994</span><input required type="tel" pattern="[0-9 ()-]{9,16}" placeholder="55 123 45 67" {...field("phone")}/></div></label>
        {phones.map((phone,index)=><div className={styles.extraPhone} key={phone.id}><label>Əlavə telefon {index+1}<input type="tel" placeholder="+994" value={phone.value} onChange={event=>setPhones(current=>current.map(item=>item.id===phone.id?{...item,value:event.target.value}:item))}/></label><button type="button" aria-label="Əlavə telefonu sil" onClick={()=>setPhones(current=>current.filter(item=>item.id!==phone.id))}><Trash2 size={16}/></button></div>)}
        <button type="button" className={styles.add} onClick={()=>setPhones(current=>[...current,{id:crypto.randomUUID(),value:""}])}><Plus size={16}/>Əlavə telefon əlavə et</button>
        {allowSocials && <label>Instagram <small>(istəyə bağlı)</small><input placeholder="@biznesiniz" {...field("instagram")}/></label>}
        <label>Subdomen <em>*</em> <small>(5–30 simvol, hərf və rəqəmlər)</small>
          <div className={styles.subdomain}><input required minLength={5} maxLength={30} pattern="[a-z0-9]{5,30}" placeholder="biznesiniz"
            value={data.subdomain} onChange={event => { const value = event.target.value.toLowerCase(); setData(current => ({ ...current, subdomain: value })); }}/><span>.axtar.az</span></div>
          {subdomainPattern.test(subdomain) && <small role="status">
            {domainStatus?.name !== subdomain ? "Subdomen yoxlanır…" : domainStatus.available ? "Subdomen boşdur." : domainStatus.message}
          </small>}
        </label>
        {topPlan&&chosenPlan&&topPlan.id!==chosenPlan.id&&<div className={styles.upgrade}>Daha geniş imkanlar üçün {topPlan.title} paketə baxa bilərsiniz.<button type="button" onClick={()=>selectPlan(topPlan.slug)}>{topPlan.title} paketə keç <ArrowRight size={14}/></button></div>}
        <section className={styles.addressField} aria-label="Biznesin ünvanı">
          <AddressPicker address={data.address} coordinates={coordinates} inputId="business-address"
            selectedMessage="Ünvan seçildi." onChange={(address, point) => {
              setData(current => ({ ...current, address }));
              setCoordinates(point);
            }}/>
        </section>
        {!traceId && (traceError ? <p className={styles.message} role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p> : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>)}{message&&<p className={styles.message} role="status">{message}</p>}<button type="submit" className={styles.submit} disabled={!traceId || submitting}><Send size={17}/>{submitting ? "Göndərilir…" : "Ödənişə keç və göndər"}</button><p className={styles.reviewNote}><LockKeyhole size={12}/>Əvvəlcə ödəniş barədə xəbərdarlıq göstəriləcək. Məlumatlarınız admin tərəfindən yoxlanılacaq və təsdiq edildikdən sonra aktiv olacaq</p>
      </form>
      <EditorPreview className={`${styles.panel} ${styles.preview}`} formId="business-editor-form" title="Biznesiniz belə görünəcək" submitLabel="Yoxlamaya göndər"><h2>3. Biznes səhifəniz belə görünəcək</h2><div className={styles.previewCard}><div className={styles.cover}>{cover&&<img src={cover} alt="Biznesin örtük şəkli"/>}</div><div className={styles.identity}><div className={styles.avatar}>{logo?<img src={logo} alt="Biznes loqosu"/>:<ImageIcon size={24}/>}</div><div className={styles.businessName}><h3>{data.name||"Biznesin adı"}</h3>{chosenPlan&&chosenPlan.level!=="start"&&<span className={styles.premium}>{chosenPlan.title}</span>}<p>{data.slogan||categories.find(option=>option.value===data.category)?.label||"Kateqoriya seçilməyib"}</p><strong className={styles.rating}><Star size={17}/>Hələ rəy yoxdur</strong></div><div className={styles.actions}><span><Eye size={14}/>İzlə</span><span><Phone size={13}/>+994 {data.phone||"55 123 45 67"}</span><span>Mesaj yaz</span></div></div>
        <div className={styles.stats}>{[[ShoppingBag,"0","Elan"],[Gem,"0","Baxış"],[Users,"0","İzləyici"]].map(([Icon,value,label])=>{const StatIcon=Icon as typeof ShoppingBag;return <div key={String(label)}><StatIcon size={21}/><strong>{String(value)}<small>{String(label)}</small></strong></div>;})}</div>
        <div className={styles.location}><span><MapPin size={14}/>{data.address||"Ünvan seçilməyib"}</span><span>{hours.length?`${sameHours?"Hər gün":hours[0].day} ${hours[0].start} – ${hours[0].end}`:"İş saatları seçilməyib"}</span><strong>Açıqdır</strong></div>
        <div className={styles.tabs}>{["Haqqımızda","Elanlar","Qalereya","Rəylər (0)"].map(value=><button type="button" key={value} className={tab===value?styles.currentTab:""} onClick={()=>setTab(value)}>{value}</button>)}</div>
        <div className={styles.previewBody}>{tab==="Haqqımızda"&&<><p className={expandedAbout?styles.expandedAbout:styles.about}>{data.about||"Biznesiniz haqqında yazdığınız məlumat burada görünəcək."}</p><button type="button" className={styles.more} onClick={()=>setExpandedAbout(current=>!current)}>{expandedAbout?"Daha az göstər":"Daha çox oxu"} →</button></>}{tab==="Elanlar"&&<p>Hələ elan əlavə edilməyib.</p>}{tab==="Rəylər (0)"&&<p>Hələ rəy yoxdur.</p>}{(tab==="Haqqımızda"||tab==="Qalereya")&&<><h3>Qalereya</h3><div className={styles.previewGallery}>{pictures.gallery.length?pictures.gallery.slice(0,4).map(picture=><img key={picture.id} src={picture.url} alt={picture.name}/>):Array.from({length:4},(_,index)=><span key={index}/>)}</div></>}</div>
      </div></EditorPreview>
    </div></div>
    {paying && chosenPlan && planPrice(chosenPlan, activePeriod) && <PaymentFlow
      preview={{ itemTitle: data.name.trim(), serviceTitle: `${chosenPlan.title} paketi`, days: activePeriod, amountAzn: planPrice(chosenPlan, activePeriod)!, notice: chosenPlan.notice }}
      prepare={createBusiness} returnUrl="/account/businesses" onClose={closePayment}/>}
  </div>;
}
