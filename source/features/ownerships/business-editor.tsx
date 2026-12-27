"use client";

import { textFields } from "@/components/text-field";
import { ImagePicker } from "@/features/uploads/image-picker";
import { PublicPreview } from "@/components/public-preview";
import { ScheduleEditor } from "./schedule-editor";
import { overlappingDays, type Schedule } from "./business-schedule";
import { primaryCategory } from "./business-areas";
import { SectorPicker } from "./sector-picker";
import { PortfolioFields } from "./sector-setup";
import { validWork } from "./sector-portfolio";
import { areaTitle, changeAreas } from "./sector-selection";
import { defaultMenu, type MenuSettings } from "./profile-menu";
import { ActivitySummary, FormNavigation } from "./business-form-navigation";
import { BusinessProfile } from "./business-profile";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, refreshSession } from "@/features/auth/session";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { BusinessLanding } from "./business-landing";
import { businessSelectionHref, type BusinessSelection } from "./business-landing-selection";
import { capacityLabels, manat, packagePeriods, packageQuotes } from "./package-match";
import { IncludedServices } from "./package-services";
import { PackageChoices } from "./package-switcher";
import { socialLink } from "./social-links";
import { socialLabels } from "./profile-revision";
import { blockKeys, extraIssue, initialForm, networks, ownSubdomain, profileBody, scheduleFor, sectionFeatures, sectionLimits, sectionRows, type Editing, type FormState, type Picture, type SectionRule } from "./business-form";
import { settingsChanges, useBusinessChanges } from "./business-form-review";
import { submitSection } from "./business-save";
import { savePageSettings, type SectionKey } from "./page-api";
import { questionIssue } from "./business-discovery";
import { BusinessDiscovery } from "./business-discovery-fields";
import { draftRows, FormSections } from "./business-form-sections";
import { sectionTabs } from "./section-list";
import type { SectionPhotos } from "./gallery-choice";
import formStyles from "./business-form.module.css";
import { BusinessTextFields } from "./business-text-fields";
import { EditorPreview } from "@/components/editor-preview";
import { ArrowLeft, ArrowRight, ImageIcon, Trash2, X } from "lucide-react";
import { activeSubdomainPlan } from "./subdomain-policy";
import { planPrice } from "./business-plans";
import { formatAzn, packageFeature, packageGalleryLimit, type PaymentRequest } from "@/features/payments/api";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { PaymentFlow } from "@/features/payments/payment-flow";
import { PhotoGrid, PhotoTools, usePhotoRotation } from "@/features/uploads/photo-editor";
import { pictureKey } from "./section-options";
import { useBusinessOptions } from "./use-business-options";
import { useOwnershipFormOptions } from "./use-ownership-form-options";
import { useSubdomain } from "./use-subdomain";
import { checkBusinessSubdomain } from "./check-subdomain";
import { businessMenuLabels, maxBusinessTraceFiles, subdomainPattern } from "./create-fields";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { CityMetroFields } from "@/features/listings/city-metro-fields";
import { AddressPicker, type Coordinates } from "@/features/listings/address-picker";
import { uploadImage } from "@/features/uploads/upload-image";
import { maxTempImageBytes } from "@/features/uploads/image-file-name";
import editor from "@/components/editor-layout.module.css";
import styles from "./business-editor.module.css";
import { isAcademy } from "./business-cards";
import { academyCover } from "@/app/ownerships/aveo-academy/cover";
import { birlikCover } from "@/app/ownerships/birlik/cover";
import { businessDays, businessPhoneNumber, businessWhatsApp, isBirlik, telegramHandle } from "./business-contact";

const reviewLabel = "Məlumatları yoxla";
const imageRule = "3 KB–10 MB ölçüdə JPG və ya PNG şəkil seçin.";
const goodImage = (file: File) => ["image/jpeg", "image/png"].includes(file.type) && file.size >= 3 * 1024 && file.size <= maxTempImageBytes;

export function BusinessEditorEntry(selection: BusinessSelection) {
  const { customer, loading, error } = useSession();
  const next = businessSelectionHref(selection.initialPlan, selection.initialPeriod, true);
  useEffect(() => {
    if (!loading && !error && !customer) openLoginModal({ next });
  }, [customer, loading, error, next]);
  if (loading) return <LoadingSpinner label="Hesab yoxlanılır"/>;
  if (!customer && error) return <p className={styles.message} role="alert">{error} <button type="button" onClick={() => void refreshSession()}>Yenidən cəhd et</button></p>;
  if (!customer) return <BusinessLanding {...selection}/>;
  return <BusinessEditor key={customer.id} {...selection}/>;
}

export function BusinessEditor({ initialPlan, initialPeriod, edit }: BusinessSelection & { edit?: Editing }) {
  const brand = edit && (isAcademy(edit.source) ? academyCover : isBirlik(edit.source) ? birlikCover : undefined);
  const [initial] = useState(() => initialForm(edit && brand ? { ...edit, source: { ...edit.source, cover_image_full: brand.image } } : edit));
  const [blocks, setBlocks] = useState(initial.blocks);
  const [works, setWorks] = useState(initial.works);
  const [photos, setPhotos] = useState(initial.photos);
  const router = useRouter();
  const options = useOwnershipFormOptions();
  const cities = useBusinessOptions("cities");
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace(!edit);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [planId, setPlanId] = useState(initialPlan);
  const [period, setPeriod] = useState(initialPeriod);
  const [data, setData] = useState(initial.data);
  const [home, setHome] = useState(edit?.home);
  const [setup, setSetup] = useState<MenuSettings>(edit?.settings ?? defaultMenu);
  const areas = setup.areas ?? [];
  const primary = areas[0];
  const categoryId = primaryCategory(primary);
  const birlik = !!edit && isBirlik(edit.source);
  const [menuLinks, setMenuLinks] = useState<string[]>(edit ? initial.menu : Object.keys(businessMenuLabels));
  // Packages come from the API: prices per period, features (own + inherited from the parent packages), notice
  const packages = useBusinessPackages();
  const plans = packages.plans;
  const chosenPlan = edit ? plans.find(item => item.id === edit.source.package?.id) : plans.find(item => item.slug === planId) ?? plans[0];
  const has = (key: string) => {
    const value = edit ? edit.page.features[key] : packageFeature(chosenPlan, key)?.value;
    return value != null && value !== "" && String(value) !== "0" && value !== false;
  };
  // The address is chosen once: later it is only shown
  const savedDomain = edit ? ownSubdomain(edit.source.subdomain) : "";
  const allowSubdomain = has("subdomain") && !savedDomain && (!edit || activeSubdomainPlan(edit.source.package));
  const subdomain = allowSubdomain ? data.subdomain.trim().toLowerCase() : "";
  const addressCheck = useSubdomain(subdomain, !subdomain && !!edit);
  function enterSubdomain(input: string) {
    const value = input.toLowerCase().trim();
    if (value === data.subdomain) return;
    if (message === addressCheck.message) { setMessage(""); setToast(null); }
    addressCheck.reset();
    setData(current => ({ ...current, subdomain: value }));
  }
  // The API still requires a layout ID. Activity-specific navigation is independent of it.
  const selectedTemplate = edit?.source.template || (options.data?.templates.includes("default") ? "default" : options.data?.templates[0]) || "";
  const [coordinates, setCoordinates] = useState<Coordinates | null>(initial.coordinates);
  const [pictures, setPictures] = useState(initial.pictures);
  const [selectedDays, setSelectedDays] = useState<number[]>(initial.days);
  const [schedule, setSchedule] = useState<Schedule>(initial.schedule);
  const workDays = (options.data?.week_days ?? []).filter(day => selectedDays.includes(day.id));
  const phone = businessPhoneNumber(data.phone);
  const whatsapp = businessWhatsApp(data.whatsapp);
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
  useEffect(() => {
    const current = urls.current;
    const restored = { ...initial.pictures };
    for (const key of ["logo", "cover", "gallery"] as const) {
      restored[key] = restored[key].map(item => {
        if (!item.file) return item;
        const url = URL.createObjectURL(item.file);
        current.add(url);
        return { ...item, url };
      });
    }
    setPictures(restored);
    return () => { current.forEach(url => URL.revokeObjectURL(url)); current.clear(); };
  }, [initial]);
  const periods = packagePeriods(plans);
  const activePeriod = edit || periods.includes(period) ? period : periods[0] ?? period;
  const quotes = packageQuotes(plans, activePeriod);
  const quote = quotes.find(item => item.id === chosenPlan?.id);
  const price = planPrice(chosenPlan, activePeriod);
  const allowSocials = has("social_links");
  const rules = Object.fromEntries((Object.keys(sectionLimits) as SectionKey[]).map(key => {
    const saved = edit?.page.sections[key];
    const allowed = saved ? saved.allowed : has(sectionFeatures[key]);
    const max = saved ? saved.max : key === "branches" ? Number(packageFeature(chosenPlan, "branches")?.value) || 0 : sectionLimits[key];
    return [key, { allowed, max }];
  })) as Record<SectionKey, SectionRule>;
  const allows = (key: SectionKey) => rules[key].allowed;
  const menuAllowed = has("menu_order"), homeAllowed = has("home_blocks");
  // Gallery limit is the rule of the chosen package (its `gallery` feature), not a fixed number
  const planGalleryLimit = packageGalleryLimit(chosenPlan);
  const [paying, setPaying] = useState(false);
  const createdId = useRef(0);
  const galleryLimit = Math.min(planGalleryLimit, maxBusinessTraceFiles - 1 - pictures.cover.length);
  const form: FormState = { data, blocks, works, photos, schedule, coordinates, pictures, days: selectedDays, menu: menuLinks };
  const changes = useBusinessChanges({ edit, form, initial, setup, home, allows, socials: allowSocials, menuAllowed, homeAllowed });
  const sectionPhotos: SectionPhotos = {
    gallery: pictures.gallery, saved: photos,
    add(file) {
      if (!goodImage(file)) { reportError(imageRule); return; }
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      const picture = { id: crypto.randomUUID(), url, name: file.name, file };
      setPhotos(current => [...current, picture]);
      return pictureKey(picture);
    },
  };
  const rotation = usePhotoRotation([...pictures.logo, ...pictures.cover, ...pictures.gallery], (before, after) => {
    const kind = pictures.logo.includes(before) ? "logo" : pictures.cover.includes(before) ? "cover" : "gallery";
    urls.current.add(after.url);
    setPictures(current => ({ ...current, [kind]: current[kind].map(item => item.id === before.id ? after : item) }));
    releasePicture(before);
    if (kind !== "gallery") return;
    const oldKey = pictureKey(before);
    const image = pictureKey(after);
    setBlocks(current => {
      const next = { ...current };
      for (const key of blockKeys) next[key] = current[key].map(row => row.image === oldKey ? { ...row, image } : row);
      return next;
    });
    setWorks(current => current.map(row => row.image === oldKey ? { ...row, image } : row));
  }, maxTempImageBytes, 3 * 1024);
  const submitDisabled = !!rotation.busy || (edit ? changes.busy || !changes.dirty : !traceId || submitting || !price);
  const buttonLabel = submitting ? "Göndərilir…" : edit ? "Dəyişiklikləri yoxla" : reviewLabel;
  const field = textFields(data, setData);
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
      if(!goodImage(file)) { error = imageRule;continue; }
      if(added.length >= limit) {error = `Maksimum ${kind === "gallery" ? galleryLimit : 1} şəkil seçə bilərsiniz.`;break;}
      const url=URL.createObjectURL(file);urls.current.add(url);added.push({id:crypto.randomUUID(),url,name:file.name,file});
    }
    if (added.length) {
      if (kind !== "gallery") pictures[kind].forEach(releasePicture);
      setPictures(current => ({ ...current, [kind]: kind === "gallery" ? [...current.gallery, ...added] : added }));
    }
    if (error) reportError(error);
    else setMessage("");
  }
  function releasePicture(picture: Picture) {
    if (urls.current.delete(picture.url)) URL.revokeObjectURL(picture.url);
  }
  function remove(kind: keyof typeof pictures, picture: Picture) {
    const key = pictureKey(picture);
    if (kind === "gallery" && [...blockKeys.flatMap(name => blocks[name]), ...works].some(row => row.image === key)) setPhotos(current => [...current, picture]);
    else releasePicture(picture);
    setPictures(current => ({ ...current, [kind]: current[kind].filter(item => item.id !== picture.id) }));
  }
  function resetMedia(kind: "logo" | "cover") {
    const original = initial.pictures[kind];
    if (!pictures[kind].length && !original.length) return null;
    if (pictures[kind][0]?.id === original[0]?.id) return null;
    return <button type="button" className={formStyles.inlineAction} onClick={() => {
      pictures[kind].forEach(releasePicture);
      setPictures(current => ({ ...current, [kind]: original }));
    }}>{original.length ? (kind === "logo" ? "Əvvəlki loqonu qaytar" : "Əvvəlki örtüyü qaytar") :
      (kind === "logo" ? "Loqonu sil" : "Örtüyü sil")}</button>;
  }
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
    if (allowSubdomain && !subdomainPattern.test(subdomain)) { reportError("Düzgün subdomen daxil edin."); return null; }
    if (!data.name.trim() || !data.slogan.trim() || !data.about.trim()) {
      reportError("Biznes adı, sloqan və fəaliyyət barədə məlumatı daxil edin.");
      return null;
    }

    if (!categoryId || !options.data?.categories.some(row => row.id === categoryId)) {
      reportError("Əsas fəaliyyət sahəsi hazırda əlçatan deyil. Başqa sahə seçin və ya yenidən cəhd edin.");
      return null;
    }
    if (!options.data?.templates.includes(selectedTemplate)) { reportError("Səhifə məlumatlarını yükləmək alınmadı. Yenidən cəhd edin."); return null; }
    const weekDays = businessDays(workDays.map(day => day.id));
    if (!weekDays.length) { reportError("Ən azı bir iş günü seçin."); return null; }
    const mobile = phone;
    if (!mobile) { reportError("Əsas telefon nömrəsini yoxlayın."); return null; }
    return { categoryId, weekDays, mobile, plan: chosenPlan, days: activePeriod, menu: options.data.menu_links.filter(section => menuLinks.includes(section)) };
  }

  function reviewIssue() {
    if (allows("branches") && blocks.branches.length > Math.max(rules.branches.max, initial.blocks.branches.length))
      return "Bu paketdə " + rules.branches.max + " filial göstərmək olar. Filial sayını azaldın və ya paketi dəyişin.";
    if (allows("works") && works.some(row => !validWork(row))) return "Portfolioda müştərini, razılığı, layihəni və görülən işi yoxlayın.";
    const issueRow = allows("faq") && questionIssue(blocks.faq);
    if (issueRow) return issueRow.message;
    if (allowSubdomain && (subdomain || !edit) && addressCheck.status !== "free") return addressCheck.message;
    return extraIssue(form, allows, allowSocials, edit && initial);
  }

  // Check again after an inline switch: different plans enable different fields.
  function submit(event:FormEvent) {
    event.preventDefault();
    if (rotation.busy) return;
    const problem = reviewIssue();
    if (problem) {
      const issueRow = allows("faq") && questionIssue(blocks.faq);
      if (issueRow && issueRow.message === problem) {
        const field = document.getElementById("faq-" + issueRow.index + "-" + issueRow.field);
        const section = field?.closest("details");
        if (section) section.open = true;
        field?.focus();
      } else if (problem === addressCheck.message) document.getElementById("business-subdomain")?.focus();
      return reportError(problem);
    }
    if (submitLock.current || submitDisabled) return;
    // Allow unrelated edits to legacy profiles that have no identifiable area yet.
    if (!categoryId && (!edit || edit.settings.areas?.length || areas.length)) {
      reportError("Fəaliyyət sahəsini seçin.");
      document.getElementById("business-activities")?.focus();
      return;
    }

    if (edit) {
      if (!data.name.trim() || !data.slogan.trim() || !data.about.trim()) return reportError("Biznes adı, sloqan və fəaliyyət barədə məlumatı daxil edin.");
      if (!selectedDays.length) return reportError("Ən azı bir iş günü seçin.");
      if (!phone) return reportError("Əsas telefon nömrəsini yoxlayın.");
      if (initial.pictures.gallery.length && !pictures.gallery.length) return reportError("Ən azı bir qalereya şəkli saxlayın.");
      if (pictures.gallery.length > Math.max(planGalleryLimit, initial.pictures.gallery.length)) return reportError("Qalereyada paket limitini yoxlayın.");
      setMessage(""); setToast(null);
      changes.review();
      return;
    }
    if (!checkedFields()) return;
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
      // The current create API requires a unique key even without a custom address.
      // Never reuse a Premium name after switching to a lower plan.
      const domainKey = allowSubdomain ? subdomain : "b" + crypto.randomUUID().replaceAll("-", "").slice(0, 24);
      const domain = await checkBusinessSubdomain(domainKey);
      if (allowSubdomain && !domain.available) addressCheck.taken(domainKey);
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
          ...profileBody(form, allowSocials),
          mobile_number: fields.mobile, subdomain: domainKey, active_menu_links: fields.menu, work_days: fields.weekDays,
          category_id: fields.categoryId, template: selectedTemplate,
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
      const failed: string[] = [];
      const settings = settingsChanges({ form, initial, setup, home, menuAllowed, homeAllowed });
      if (settings.labels.length) await savePageSettings(createdId.current, settings.body).catch(() => failed.push("menyu və ana səhifə"));
      for (const key of Object.keys(sectionLimits) as SectionKey[]) {
        if (!allows(key) || !sectionRows(key, form).length) continue;
        await submitSection(createdId.current, key, form, setMessage).catch(error => failed.push(error instanceof Error ? error.message : key));
      }
      setMessage("Biznes yaradıldı, ödənişə keçilir…");
      if (failed.length) reportError("Biznes yaradıldı, bəzi bölmələr saxlanmadı. «Bizneslərim» bölməsindən yenidən göndərin: " + failed.join("; "));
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
  const logo = pictures.logo[0]?.url, cover = pictures.cover[0]?.url;
  const customCover = brand && pictures.cover[0]?.url === brand.image && !pictures.logo[0]?.file ? brand : undefined;
  if (changes.receipt) return changes.receipt;
  const availableLinks = menuLinks;
  const profileData = {
    status: "active", recommended: false, level: planId,
    ...edit?.source, id: edit?.source.id ?? 0, page: null,
    main_image: null, cover_image: null, images: [], url: null,
    latitude: null, longitude: null, lat: null, lng: null, subway: null,
    website: data.website, email: data.email, whatsapp: data.whatsapp,
    delivery_available: data.delivery, credit_available: data.credit,
    title: data.name.trim() || "Biznesin adı", slogan: data.slogan.trim(),
    description: data.about.trim(), template: selectedTemplate, address: data.address.trim(),
    city: data.city ? { id: Number(data.city), title: cities.options.find(city => city.value === data.city)?.label } : null,
    category: categoryId ? { id: categoryId, title: areaTitle(primary) } : edit?.source.category,
    activity_areas: areas,
    active_menu_links: availableLinks,
    main_image_full: logo, cover_image_full: cover, images_full: pictures.gallery.map(item => item.url),
    mobile_number: data.phone, subdomain: allowSubdomain ? subdomain : savedDomain, ...coordinates,
    socials: allowSocials ? Object.fromEntries(networks.map(key => [key, data[key].trim()])) : edit?.source.socials,
    work_days: selectedDays.map(String), work_schedule: scheduleFor(selectedDays, schedule),
  };
  const rows = draftRows(blocks, rules, sectionPhotos);
  const tabs = sectionTabs(rows);
  const profile = <BusinessProfile draft draftPhotos={[...pictures.gallery, ...photos]} draftHome={home} customCover={customCover} rows={rows} offers={null} posts={[]} categories={[]} query="" page={1}
    business={profileData} setup={{ ...setup, works: allows("works") ? works : [] }}/>;
  return <div className={`${styles.page} ${editor.editor}`} data-business-editor><div className="page-shell"><div className={editor.heading}><Link prefetch={false} href={edit?.back ?? businessSelectionHref(planId, activePeriod)}
      aria-label={edit ? "Geri qayıt" : "Paketlərə qayıt"} onClick={event => {
        if (changes.dirty) { event.preventDefault(); changes.cancel(); }
      }}><ArrowLeft size={23}/></Link><h1>{edit ? "Biznesi redaktə et" : "Yeni biznes yarat"}</h1></div>
    {changes.modal}
    {toast && <div className={styles.toast}><span role="alert">{toast.text}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setToast(null)}><X size={18}/></button>
    </div>}
    <div className={`${styles.layout} ${styles.creation}`}>
      {edit ? <aside className={`${styles.panel} ${styles.summary} ${formStyles.summary}`}>
        <strong>{edit.source.title}</strong>
        <p>{edit.page.active ? "Mövcud paket saxlanır. Yeni ödəniş tələb olunmur." : "Paket aktiv deyil. Doldurduğunuz bölmələr paket aktiv olanda görünəcək."}</p>
        {Object.entries({ "business-editor-form": "Biznes məlumatları", "profile-work": "Portfolio", "profile-media": "Vizual materiallar",
          "profile-hours": "İş vaxtı", "profile-contact": "Əlaqə", "profile-extra": "Əlavə bölmələr" }).map(([id, title]) =>
          <button key={id} type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start" })}>{title}</button>)}
        <Link prefetch={false} href={edit.back} onClick={event => { if (changes.dirty) { event.preventDefault(); changes.cancel(); } }}>Geri qayıt</Link>
      </aside> : <section className={`${styles.panel} ${styles.summary}`} aria-label="Seçilmiş paket">
        {packages.loading ? <LoadingSpinner label="Paketlər yüklənir"/> : packages.error ? (
          <p role="alert">{packages.error} <button type="button" onClick={packages.retry}>Yenidən cəhd et</button></p>
        ) : quote ? <>
          <PackageChoices plan={quote} quotes={quotes} select={plan => selectPlan(plan.slug, activePeriod)}
            days={activePeriod} periods={periods} onDays={days => selectPlan(quote.slug, days)}/>
          <div className={styles.included}>
            <h3 aria-live="polite">{quote.name} · {activePeriod} gün · {manat(quote.price)}</h3>
            <p>{capacityLabels(quote).join(" · ")}</p>
            <p><IncludedServices plan={quote}/></p>
            {quote.notice && <p>{quote.notice}</p>}
          </div>
        </> : <p role="alert">Paket və ya müddət artıq mövcud deyil.</p>}
      </section>}
      <form id="business-editor-form" className={`${styles.panel} ${styles.form} ${editor.form}`} onSubmit={submit} inert={submitting || changes.busy}><h2>Biznes məlumatları</h2>
        <SectorPicker required value={areas} onChange={next => setSetup(changeAreas(setup, next))}/>
        {options.error && <p role="alert">{options.error} <button type="button" onClick={options.retry}>Yenidən cəhd et</button></p>}
        {primary && <ActivitySummary areas={areas} links={availableLinks} setup={setup} birlik={birlik}/>}
        <CityMetroFields idPrefix="business" className={styles.selectField} cities={cities} city={data.city} metro={data.subway} autoOpenMetro
          onCityChange={value => {
            if (value === data.city) return;
            setData(current => ({ ...current, city: value, subway: "", address: "" }));
            setCoordinates(null);
          }}
          onMetroChange={value => setData(current => ({ ...current, subway: value }))}/>
        <BusinessTextFields name={field("name")} slogan={field("slogan")} about={field("about")}/>
        {allows("works") && <div id="profile-work"><PortfolioFields photos={sectionPhotos} max={rules.works.max} state={edit?.page.sections.works} rows={works} onChange={setWorks}/></div>}
        {!!options.data?.menu_links.length && <fieldset className={styles.menuOptions}>
          <legend>Biznes səhifəsinin bölmələri</legend>
          {Object.entries(businessMenuLabels).filter(([key]) => options.data?.menu_links.includes(key)).map(([key, label]) => (
            <label key={key}><input type="checkbox" checked={menuLinks.includes(key)} onChange={event => {
              const checked = event.target.checked;
              setMenuLinks(current => checked ? [...current, key] : current.filter(item => item !== key));
            }}/>{label}</label>
          ))}
        </fieldset>}
        {primary && (menuAllowed || homeAllowed) && <FormNavigation menuAllowed={menuAllowed} homeAllowed={homeAllowed} tabs={tabs} suggested={primary} setup={setup} home={home} setSetup={setSetup} setHome={setHome}
          title={data.name || "Biznes səhifəsi"} links={availableLinks} birlik={birlik}/>}
        <h3 id="profile-media">Vizual materiallar</h3>
        <div className={styles.uploadSection}><strong>Biznes loqosu <em>*</em></strong><div className={styles.logoUpload}><div className={styles.logoSample}>{logo?<img src={logo} alt="Biznes loqosu"/>:<ImageIcon size={28}/>}</div>{uploadBox("logo","Loqo yüklə")}</div>{pictures.logo[0] && <PhotoTools item={pictures.logo[0]} rotation={rotation} disabled={submitting}/>}{resetMedia("logo")}</div>
        <div className={styles.uploadSection}><strong>Üz qabığı <small>(istəyə bağlı)</small></strong>{uploadBox("cover","Örtük şəkli yüklə")}{cover&&<div className={styles.coverThumb}><img src={cover} alt="Örtük şəkli"/><button type="button" aria-label="Örtük şəklini sil" onClick={()=>remove("cover",pictures.cover[0])}><Trash2 size={15}/></button></div>}</div>
        {pictures.cover[0] && <PhotoTools item={pictures.cover[0]} rotation={rotation} disabled={submitting}/>}
        {initial.pictures.cover.length ? resetMedia("cover") : null}
        <div className={styles.uploadSection}><strong>Qalereya şəkilləri <em>*</em><span className={styles.count}>{pictures.gallery.length} / {galleryLimit} şəkil</span></strong>{uploadBox("gallery","Şəkil əlavə et")}
          <PhotoGrid items={pictures.gallery} change={gallery => setPictures(current => ({ ...current, gallery }))}
            remove={picture => remove("gallery", picture)} rotation={rotation} disabled={submitting}/>
        </div>
        {rotation.error && <p role="alert">{rotation.error}</p>}
        <fieldset className={styles.menuOptions}>
          <legend id="profile-hours">İş günləri <em>*</em></legend>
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
          <strong>İş saatları · Bakı vaxtı</strong>
          <p>Saatları hamısına bir dəfəyə və ya hər gün üçün ayrı yazın.</p>
          <ScheduleEditor days={workDays.map(day => day.id)} value={schedule} onChange={setSchedule}/>
          {overlappingDays(selectedDays, schedule).size > 0 && <p role="alert">İş saatları üst-üstə düşür.</p>}
        </div>}
        <h3 id="profile-contact">Əlaqə məlumatları</h3>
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
        <label>E-poçt<input type="email" maxLength={150} placeholder="info@example.az" {...field("email")}/></label>
        <label>Mövcud saytınıza link <small>(əlaqə üçün)</small><input type="url" maxLength={250} placeholder="https://example.az" {...field("website")}/></label>
          <label>WhatsApp<input type="tel" maxLength={20} placeholder="+994" {...field("whatsapp")}/></label>
          <div className={formStyles.channelActions}>
            {phone && whatsapp?.recipient !== "+" + phone && <button type="button" onClick={() =>
              setData(current => ({ ...current, whatsapp: "+" + phone }))}>Əsas nömrəni istifadə et</button>}
            {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer">WhatsApp-da yoxla ↗</a>}
          </div>
          {data.whatsapp && !whatsapp && <p role="status" className={formStyles.hint}>WhatsApp nömrəsini tam yazın.</p>}
        {allowSocials ? <details className={formStyles.socials}>
          <summary>Sosial şəbəkələr</summary>
          {networks.map(key => {
            const handle = key === "telegram" && telegramHandle(data[key]);
            const href = key === "telegram" ? handle && "https://t.me/" + handle : socialLink(key, data[key]);
            return <div key={key}>
              <label>{socialLabels[key]}<input maxLength={350} placeholder="Profil keçidi və ya istifadəçi adı" {...field(key)}/></label>
              {href && <div className={formStyles.channelActions}><a href={href} target="_blank" rel="noopener noreferrer">{socialLabels[key]} profilini yoxla ↗</a></div>}
            </div>;
          })}
        </details> : <p className={formStyles.hint}>Sosial keçidlər uyğun paketlə açılır. Mövcud hesablar saxlanır.</p>}
        {allowSubdomain && <div className={styles.domainField}>
          <label htmlFor="business-subdomain">Axtar.az-da qısa ünvan {!edit && <em>*</em>}</label>
          <div className={styles.subdomain}>
            <input id="business-subdomain" required={!edit} minLength={5} maxLength={25}
              pattern={subdomainPattern.source} placeholder="biznesiniz" autoCapitalize="none" spellCheck={false}
              aria-describedby="subdomain-status" aria-invalid={["invalid", "taken"].includes(addressCheck.status)}
              value={data.subdomain} onChange={event => enterSubdomain(event.target.value)}/>
            <span>.axtar.az</span>
          </div>
          <small role="status" id="subdomain-status">{addressCheck.message}</small>
          {addressCheck.status === "error" && <button type="button" onClick={addressCheck.retry}>Yenidən yoxla</button>}
          {addressCheck.choices.length > 0 && <div>Boş ünvanlar
            {addressCheck.choices.map(name =>
              <button type="button" key={name} onClick={() => enterSubdomain(name)}>{name}.axtar.az</button>)}
          </div>}
        </div>}
        {savedDomain && <p className={formStyles.hint}>Qısa ünvan: {savedDomain}.axtar.az</p>}
        <section className={styles.addressField} aria-label="Biznesin ünvanı">
          <AddressPicker key={data.city} confirmPin required={false} address={data.address} coordinates={coordinates} inputId="business-address"
            selectedMessage="Ünvan seçildi." onChange={(address, point) => {
              setData(current => ({ ...current, address }));
              setCoordinates(point);
            }}/>
        </section>
        <fieldset className={styles.menuOptions}>
          <legend>İmkanlar</legend>
          <label><input type="checkbox" checked={data.delivery} onChange={e => setData({ ...data, delivery: e.target.checked })}/>Çatdırılma</label>
          <label><input type="checkbox" checked={data.credit} onChange={e => setData({ ...data, credit: e.target.checked })}/>Kredit və ya taksit</label>
        </fieldset>
        <div id="profile-extra">
          {allows("faq") && <BusinessDiscovery rows={blocks.faq} max={rules.faq.max} state={edit?.page.sections.faq}
            onQuestions={faq => setBlocks(current => ({ ...current, faq }))}/>}
          <FormSections photos={sectionPhotos} rules={rules} states={edit?.page.sections} value={blocks} onChange={setBlocks}/>
        </div>
        <p className={formStyles.hint}>{edit ? "Göndərməzdən əvvəl dəyişiklikləri bir yerdə görəcəksiniz." : "Doldurduğunuz bölmələr biznes təsdiqlənəndən və paket aktiv olandan sonra görünür."}</p>
        {!edit && chosenPlan && price && <div className={styles.reviewInfo}>
          <strong>{chosenPlan.title} · {activePeriod} gün · {formatAzn(price)} ₼</strong>
          <p>Növbəti addımda məlumatları yoxlayıb biznesinizi yaradacaqsınız.</p>
          <p>Biznes yoxlanıb təsdiqləndikdən sonra aktivləşir.</p>
        </div>}
        {!edit && !traceId && (traceError ? <p className={styles.message} role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p> : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>)}
        {message && <p className={styles.message} role="status">{message}</p>}
        <button type="submit" className={styles.submit} disabled={submitDisabled}>
          {buttonLabel}<ArrowRight size={17}/>
        </button>
      </form>
      <EditorPreview className={`${styles.panel} ${styles.preview}`} formId="business-editor-form" title="Biznesiniz belə görünəcək"
        submitLabel={buttonLabel} submitDisabled={submitDisabled}>
        <PublicPreview>
          {profile}
        </PublicPreview>
      </EditorPreview>
    </div></div>
    {!edit && paying && chosenPlan && planPrice(chosenPlan, activePeriod) && <PaymentFlow
      preview={{ itemTitle: data.name.trim(), serviceTitle: `${chosenPlan.title} paketi`, days: activePeriod, amountAzn: planPrice(chosenPlan, activePeriod)!, notice: [chosenPlan.notice, "Biznes yaradıldıqdan sonra paketi dərhal və ya «Bizneslərim» bölməsindən daha sonra ödəyə bilərsiniz."].filter(Boolean).join(" ") }}
      prepare={createBusiness} returnUrl="/account/businesses" onClose={closePayment}/>}
  </div>;
}
