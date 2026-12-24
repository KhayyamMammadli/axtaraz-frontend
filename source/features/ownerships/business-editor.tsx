"use client";

import { textFields } from "@/components/text-field";
import { ImagePicker } from "@/features/uploads/image-picker";
import { PreviewFrame, PublicPreview } from "@/components/public-preview";
import { ProfileBrandEditor } from "./profile-brand-editor";
import { ScheduleEditor } from "./schedule-editor";
import { overlappingDays, type Schedule } from "./business-schedule";
import { initialAreas, primaryCategory } from "./business-areas";
import { SectorPicker } from "./sector-picker";
import { PortfolioFields } from "./sector-setup";
import { blockKeys } from "./business-form";
import { validWork } from "./sector-portfolio";
import { areaTitle, changeAreas, sectorOf } from "./sector-selection";
import { defaultMenu, menuKey, type MenuSettings } from "./profile-menu";
import { storefrontKey } from "./storefront";
import { ActivitySummary, FormNavigation } from "./business-form-navigation";
import { saveMenu } from "./profile-menu-editor";
import { BusinessProfile } from "./business-profile";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession, refreshSession } from "@/features/auth/session";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { PackageSample } from "./package-sample";
import { PackageSwitcher } from "./package-switcher";
import { PackageExample } from "./package-example";
import { plans as catalogPlans, packageQuotes, type PackageQuote } from "./package-match";
import { blankTrialFields, extraFields } from "./package-trial-form";
import { TrialProvider, useTrial, withTrial } from "./package-trial";
import { hasBlock, profileForPlan } from "./package-profile";
import { trialOffer, offerHref, readOffer, type DraftOffer } from "./package-draft";
import { OfferSummary } from "./offer-summary";
import { IncludedServices } from "./package-services";
import { BusinessDialog } from "./business-dialog";
import { OfferReview } from "./offer-review";
import { BusinessLanding } from "./business-landing";
import { businessSelectionHref, planName, type BusinessSelection } from "./business-landing-selection";
import { socialLink } from "./social-links";
import { socialLabels } from "./profile-revision";
import { editableWorks } from "./sector-portfolio";
import { publicPortfolio } from "./portfolio";
import { extraIssue, initialForm, localChanges, pendingSocials, networks, scheduleFor, type Editing, type Picture } from "./business-form";
import { isDraftId, saveForm } from "./business-form-store";
import { useBusinessChanges } from "./business-form-review";
import { discoveryFeatures, questionIssue } from "./business-discovery";
import { BusinessDiscovery, QuestionsPreview } from "./business-discovery-fields";
import { draftTabs, DraftSections, FormSections } from "./business-form-sections";
import formStyles from "./business-form.module.css";
import { BusinessTextFields } from "./business-text-fields";
import { EditorPreview } from "@/components/editor-preview";
import { ArrowLeft, ArrowRight, ImageIcon, Trash2, X } from "lucide-react";
import { activeSubdomainPlan, offersSubdomain } from "./subdomain-policy";
import { businessPlanLook, enabledFeatures, planPrice } from "./business-plans";
import { BusinessPackageIcon } from "./business-package-icon";
import { featureLabel, formatAzn, packageFeature, packageGalleryLimit, type PaymentRequest } from "@/features/payments/api";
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

type Entry = BusinessSelection & { previewSample?: boolean; draftId?: string };

export function BusinessEditorEntry(selection: Entry) {
  if (selection.offer === undefined) return <ActiveBusinessEditor {...selection}/>;
  const draft = readOffer(selection);
  if (!draft?.plan.ids.size) return <p className={styles.message}>Paket seçimini yoxlayın. <Link href="/ownerships/create">Paketlərə qayıt</Link></p>;
  return <DraftEditor {...selection} draft={draft}/>;
}

function DraftEditor(props: Entry & { draft: DraftOffer }) {
  const id = useSearchParams().get("draft");
  if (!id) return <TrialEditor key={props.draft.back} {...props}/>;
  if (!isDraftId(id)) return <p className={styles.message}>Qaralamanın linki yanlışdır. <Link href="/ownerships/create">Paketlərə qayıt</Link></p>;
  return <TrialProvider draftId={id}><TrialEditor key={props.draft.back} {...props} draftId={id}/></TrialProvider>;
}

// The editor initializes its fields once. Wait for local files before mounting it.
function TrialEditor(props: Entry & { draft: DraftOffer }) {
  const { status } = useTrial();
  if (status === "loading") return <LoadingSpinner label="Qaralama açılır"/>;
  return <BusinessEditor {...props}/>;
}

function ActiveBusinessEditor(selection: BusinessSelection) {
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

export function BusinessEditor({ initialPlan, initialPeriod, edit: original, draft: initialOffer, previewSample, draftId, onApprove }: Entry & { onApprove?: () => Promise<string | undefined>; edit?: Editing; draft?: DraftOffer }) {
  const { trial, status, returnChoice, update: updateTrial } = useTrial();
  const restored = initialOffer && !original ? trial?.fields : undefined;
  const [approving, setApproving] = useState(false);
  const [sample, setSample] = useState(!!initialOffer && !!previewSample);
  const [panel, setPanel] = useState<"studio" | "review">();
  const [draft, setDraft] = useState(initialOffer);
  function changeOffer(plan: PackageQuote) {
    if (plan.slug === draft?.plan.slug && plan.days === draft.plan.days) return;
    const offer = trialOffer;
    const href = (details: boolean) => offerHref(plan.slug, plan.days, details);
    if (returnChoice) returnChoice.current = { initialPlan: plan.slug, initialPeriod: plan.days, offer };
    setDraft({ plan, back: href(false) });
    setPlanId(plan.slug);
    setPeriod(plan.days);
    setMessage("");
    setToast(null);
    if (offersSubdomain(plan.slug) !== allowSubdomain) addressCheck.reset();
    window.history.replaceState(null, "", href(true) + (draftId ? "&draft=" + draftId : ""));
  }
  const includes = (id: number) => !draft || draft.plan.ids.has(id);
  const brand = original && (isAcademy(original.source) ? academyCover : isBirlik(original.source) ? birlikCover : undefined);
  const [edit] = useState(() => original && ({
    ...original,
    source: brand ? { ...original.source, cover_image_full: brand.image } : original.source,
    settings: initialAreas(original.source, original.settings, original.draft?.data?.category),
  }));
  const [initial] = useState(() => withTrial(initialForm(edit), initialOffer && !edit ? trial : null));
  const [blocks, setBlocks] = useState(initial.blocks);
  const [savedWorks] = useState(() => edit ? editableWorks(publicPortfolio(edit.source)) : []);
  const router = useRouter();
  const options = useOwnershipFormOptions();
  const cities = useBusinessOptions("cities");
  const { traceId, error: traceError, retry: retryTrace } = useUploadTrace(!edit && !draft);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [planId, setPlanId] = useState(initialPlan);
  const [changingPlan, setChangingPlan] = useState(false);
  const [period, setPeriod] = useState(initialPeriod);
  const [data, setData] = useState(initial.data);
  const { customer } = useSession();
  const [home, setHome] = useState(edit?.home ?? restored?.home);
  const [setup, setSetup] = useState<MenuSettings>(edit?.settings ?? restored?.setup ?? defaultMenu);
  const areas = setup.areas ?? [];
  const primary = areas[0];
  const categoryId = primaryCategory(primary);
  const birlik = !!edit && isBirlik(edit.source);
  const [menuLinks, setMenuLinks] = useState<string[]>(edit?.base.menu ?? restored?.menuLinks ?? Object.keys(businessMenuLabels));
  const allowSubdomain = draft ? includes(69) : edit ? activeSubdomainPlan(edit.source.package) : offersSubdomain(planId);
  const subdomain = allowSubdomain ? data.subdomain.trim().toLowerCase() : "";
  const unchangedDomain = !!edit && subdomain === edit.source.subdomain?.toLowerCase();
  const addressCheck = useSubdomain(subdomain, unchangedDomain);
  function enterSubdomain(input: string) {
    const value = input.toLowerCase().trim();
    if (value === data.subdomain) return;
    if (message === addressCheck.message) { setMessage(""); setToast(null); }
    addressCheck.reset();
    setData(current => ({ ...current, subdomain: value }));
  }
  // The API still requires a layout ID. Activity-specific navigation is independent of it.
  const selectedTemplate = initial.template || (options.data?.templates.includes("default") ? "default" : options.data?.templates[0]) || "";
  const [coordinates, setCoordinates] = useState<Coordinates | null>(initial.coordinates);
  const [pictures, setPictures] = useState(initial.pictures);
  const [selectedDays, setSelectedDays] = useState<number[]>(edit?.base.days ?? restored?.selectedDays ?? []);
  const [schedule, setSchedule] = useState<Schedule>(initial.schedule);
  useEffect(() => {
    if (!draft || sample) return;
    const { name, slogan, about } = data;
    const fields = extraFields({ data, blocks, coordinates, schedule, selectedDays, menuLinks, setup, home });
    const gallery = pictures.gallery.flatMap(item => item.file ? [item.file] : []);
    updateTrial({ name, slogan, about, logo: pictures.logo[0]?.file, cover: pictures.cover[0]?.file, gallery, fields }, draft.plan);
  }, [draft, sample, data, pictures, blocks, coordinates, schedule, selectedDays, menuLinks, setup, home, updateTrial]);

  function clearTrial() {
    if (!window.confirm("Bu brauzerdə saxlanmış biznes məlumatları və şəkillər silinsin? Paket seçiminiz qalacaq.")) return;
    const empty = blankTrialFields();
    setData(empty.data);
    setBlocks(empty.blocks);
    setCoordinates(null);
    setSchedule(empty.schedule);
    setSelectedDays([]);
    setMenuLinks(empty.menuLinks);
    setSetup(empty.setup);
    setHome(undefined);
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
    setPictures({ logo: [], cover: [], gallery: [] });
    setMessage("");
  }
  const workDays = (options.data?.week_days ?? []).filter(day => selectedDays.includes(day.id));
  const phone = businessPhoneNumber(data.phone);
  const whatsapp = businessWhatsApp(data.whatsapp);
  const suggestions = pendingSocials(edit);
  const [savedPictures] = useState(() => edit && initialForm({ ...edit, draft: undefined }).pictures);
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
  // Packages come from the API: prices per period, features (own + inherited from the parent packages), notice
  const packages = useBusinessPackages();
  const plans = packages.plans;
  const chosenPlan = draft ? undefined : edit ? plans.find(item => item.id === edit.source.package?.id) : plans.find(item => item.slug === planId);
  const packageName = (chosenPlan?.slug ?? edit?.source.package?.title ?? edit?.source.level ?? planId).trim().toLowerCase();
  const allowBrand = draft ? includes(77) : packageName === "enterprise" && (!edit || activeSubdomainPlan(edit.source.package));
  const branchLimit = draft?.plan.branches ?? catalogPlans.find(plan => plan.slug === (packageName === "biznes" ? "business" : packageName))?.branches;
  const discovery = discoveryFeatures(chosenPlan?.slug ?? (edit ? edit.source.package?.title ?? edit.source.level : planId), draft?.plan.ids);
  const activePeriod = period;
  const price = planPrice(chosenPlan, activePeriod);
  const periods = [...new Set(plans.flatMap(item => item.prices.map(entry => entry.days)))].sort((a, b) => a - b);
  const allowSocials = draft ? includes(12) : edit?.social ?? (packageFeature(chosenPlan, "social_links")?.value === "1");
  // Gallery limit is the rule of the chosen package (its `gallery` feature), not a fixed number
  const planGalleryLimit = packageGalleryLimit(chosenPlan);
  const [paying, setPaying] = useState(false);
  const createdId = useRef(0);
  const galleryLimit = Math.min(planGalleryLimit, maxBusinessTraceFiles - 1 - pictures.cover.length);
  const form = { data, blocks, schedule, template: initial.template, coordinates, pictures };
  const changes = useBusinessChanges(edit, form, initial, selectedDays, menuLinks, setup, home);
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
    setSetup(current => ({ ...current, works: (current.works ?? savedWorks).map(row =>
      row.image === oldKey ? { ...row, image } : row) }));
  }, maxTempImageBytes, 3 * 1024);
  const submitDisabled = !!rotation.busy || (!draft && (edit ? changes.busy || !changes.dirty : !traceId || submitting || !price));
  const buttonLabel = onApprove ? "Dəyişiklikləri yoxla" : draft ? "Seçimi yoxla" : submitting ? "Göndərilir…" : edit ? "Dəyişiklikləri yoxla" : reviewLabel;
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
      if(!["image/jpeg","image/png"].includes(file.type) || file.size < 3 * 1024 || file.size > maxTempImageBytes) { error = "3 KB–10 MB ölçüdə JPG və ya PNG şəkil seçin.";continue; }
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
    releasePicture(picture);
    setPictures(current => ({ ...current, [kind]: current[kind].filter(item => item.id !== picture.id) }));
  }
  function resetMedia(kind: "logo" | "cover") {
    const original = savedPictures?.[kind] ?? [];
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
    if (includes(55) && branchLimit != null && blocks.branches.length > Math.max(branchLimit, edit ? initial.blocks.branches.length : 0))
      return "Bu paketdə " + branchLimit + " filial göstərmək olar. Filial sayını azaldın və ya paketi dəyişin.";
    if (includes(20) && setup.works?.some(row => !validWork(row))) return "Portfolioda müştərini, razılığı, layihəni və görülən işi yoxlayın.";
    const issueRow = discovery.faq && questionIssue(blocks.faq);
    if (issueRow) return issueRow.message;
    if (allowSubdomain && !unchangedDomain && (!draft || subdomain) && addressCheck.status !== "free")
      return addressCheck.message;
    if (!draft) return;
    const enabled = { ...blocks };
    for (const key of blockKeys) if (!hasBlock(key, draft.plan.ids)) enabled[key] = [];
    return extraIssue(data, enabled, selectedDays, schedule, allowSocials);
  }

  // Check again after an inline switch: different plans enable different fields.
  function submit(event:FormEvent) {
    event.preventDefault();
    if (rotation.busy) return;
    const problem = reviewIssue();
    if (problem) {
      const issueRow = discovery.faq && questionIssue(blocks.faq);
      if (issueRow && issueRow.message === problem) {
        const field = document.getElementById("faq-" + issueRow.index + "-" + issueRow.field);
        const section = field?.closest("details");
        if (section) section.open = true;
        field?.focus();
      } else if (problem === addressCheck.message) document.getElementById("business-subdomain")?.focus();
      return reportError(problem);
    }
    if (draft) {
      if (onApprove && !data.name.trim()) return reportError("Biznesin adını yazın.");
      if (sample) showForm();
      setPanel("review");
      return;
    }
    if (submitLock.current || submitDisabled) return;
    // Allow unrelated edits to legacy profiles that have no identifiable area yet.
    if (!categoryId && (!edit || edit.settings.areas?.length || areas.length)) {
      reportError("Fəaliyyət sahəsini seçin.");
      document.getElementById("business-activities")?.focus();
      return;
    }
    const issue = extraIssue(data, blocks, selectedDays, schedule, allowSocials, edit?.base);
    if (issue) return reportError(issue);

    if (edit) {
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
          title: data.name.trim(),
          mobile_number: fields.mobile,
          subdomain: domainKey,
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
      const key = menuKey(createdId.current, customer?.id, false);
      try {
        if (key) {
          saveMenu(key, setup);
          if (home) saveMenu(storefrontKey(key)!, home);
          const extras = localChanges({ ...form, schedule: scheduleFor(selectedDays, schedule) }, initial, true);
          if (extras.labels.length) await saveForm(key, extras.draft);
        }
        setMessage("Biznes yaradıldı, ödənişə keçilir…");
      } catch {
        setMessage("Biznes yaradıldı. Səhifə seçimlərini bu brauzerdə saxlamaq alınmadı.");
      }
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
  const hasMenu = (key: string) => (key !== "gallery" || includes(21)) && (key !== "blog" || includes(39));
  const availableLinks = menuLinks.filter(hasMenu);
  const profileData = {
    status: "active", recommended: false, level: planId,
    ...edit?.source, id: edit?.source.id ?? 0,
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
    mobile_number: includes(13) ? data.phone : "", subdomain: allowSubdomain ? subdomain : edit?.source.subdomain, ...coordinates,
    socials: allowSocials ? Object.fromEntries(networks.map(key => [key, data[key].trim()])) : edit?.source.socials,
    work_days: selectedDays.map(String), work_schedule: scheduleFor(selectedDays, schedule),
  };
  const tabs = draftTabs(blocks, draft?.plan.ids);
  const profile = <>
    <BusinessProfile draft profileColor={allowBrand ? data.profileColor : undefined} draftGallery={pictures.gallery} draftHome={home} customCover={customCover} preview={false} offers={null} posts={[]} categories={[]} query="" page={1}
      draftQuestions={discovery.faq && <QuestionsPreview rows={blocks.faq}/>}
      draftTabs={tabs} renderDraftTab={active => <DraftSections blocks={blocks} gallery={pictures.gallery} active={active}/>}
      draftFeatures={draft?.plan.ids} {...(draft ? profileForPlan(profileData, draft.plan.ids, setup) : { business: profileData, setup })}/>

  </>;
  function showForm() {
    setSample(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has("preview")) {
      url.searchParams.delete("preview");
      window.history.replaceState(null, "", url);
    }
  }
  const preview = sample && draft ? <PackageSample plan={draft.plan}/> : profile;
  return <div className={`${styles.page} ${editor.editor}`} data-business-editor><div className="page-shell"><div className={editor.heading}><Link href={edit?.back ?? draft?.back ?? businessSelectionHref(planId, period)}
      aria-label={edit ? "Geri qayıt" : "Paketlərə qayıt"} onClick={event => {
        if (changes.dirty) { event.preventDefault(); changes.cancel(); }
      }}><ArrowLeft size={23}/></Link><h1>{edit || onApprove ? "Biznesi redaktə et" : "Yeni biznes yarat"}</h1></div>
    {draft && panel === "studio" && <PackageExample plan={draft.plan}
      plans={packageQuotes(draft.plan.days)} select={changeOffer}
      onClose={() => setPanel(undefined)}>{preview}</PackageExample>}
    {draft && panel === "review" && onApprove && <BusinessDialog wide title="Dəyişiklikləri yoxla" subtitle="Təsdiqdən sonra yalnız bu brauzerdə yenilənəcək."
      onClose={() => !approving && setPanel(undefined)} footer={<button type="button" className={styles.approveTrial} disabled={approving} onClick={async () => {
        setApproving(true);
        const issue = await onApprove();
        if (issue) { setApproving(false); setPanel(undefined); reportError(issue); }
      }}>Dəyişikliyi təsdiqlə</button>}><PreviewFrame className={styles.trialPreview}>{profile}</PreviewFrame></BusinessDialog>}
    {draft && panel === "review" && !onApprove && <OfferReview plan={draft.plan}
      name={data.name.trim()} issue={reviewIssue()} onSelect={changeOffer}
      onClose={() => setPanel(undefined)}>{profile}</OfferReview>}
    {changes.modal}
    {toast && <div className={styles.toast}><span role="alert">{toast.text}</span>
      <button type="button" aria-label="Bildirişi bağla" onClick={() => setToast(null)}><X size={18}/></button>
    </div>}
    <div className={`${styles.layout} ${styles.creation}`}>
      {edit ? <aside className={`${styles.panel} ${styles.summary} ${formStyles.summary}`}>
        <strong>{edit.source.title}</strong>
        <p>{edit.example ? "Sınaq rejimi · Yalnız bu cihazda saxlanır." : "Mövcud paket saxlanır. Yeni ödəniş tələb olunmur."}</p>
        {Object.entries({ "business-editor-form": "Biznes məlumatları", "profile-work": "Portfolio", "profile-media": "Vizual materiallar",
          "profile-hours": "İş vaxtı", "profile-contact": "Əlaqə", "profile-extra": "Əlavə bölmələr" }).map(([id, title]) =>
          <button key={id} type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start" })}>{title}</button>)}
        {!edit.example && <Link href={edit.back} onClick={event => { if (changes.dirty) { event.preventDefault(); changes.cancel(); } }}>Geri qayıt</Link>}
      </aside> : <section className={`${styles.panel} ${styles.summary}`} aria-label="Seçilmiş paket">
        {draft ? <>
          {!onApprove && <PackageSwitcher plan={draft.plan} select={changeOffer}/>}
          <OfferSummary plan={draft.plan}/>
          {!onApprove && <button className={styles.studioButton} type="button" aria-haspopup="dialog" onClick={() => setPanel("studio")}>Müştəri və sahibkar görünüşü</button>}
        </> : packages.loading ? <LoadingSpinner label="Paketlər yüklənir"/> : packages.error ? (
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
      </section>}
      <form onChangeCapture={sample ? showForm : undefined} noValidate={!!draft} id="business-editor-form" className={`${styles.panel} ${styles.form} ${editor.form}`} onSubmit={submit} inert={submitting || changes.busy}><h2>Biznes məlumatları</h2>
        {draft && !sample && !onApprove && <div className={styles.draftStatus}>
          <span role="status">{status === "error" ? "Qaralamanı saxlamaq mümkün olmadı. Dəyişikliklər itə bilər."
            : status === "saving" ? "Qaralama saxlanılır…"
            : status === "saved" ? "Qaralama bu brauzerdə saxlanıldı."
            : "Qaralama yalnız bu brauzerdə saxlanacaq."}</span>
          {trial && <button type="button" onClick={clearTrial}>Qaralamanı sil</button>}
        </div>}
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
        <BusinessTextFields showSlogan={includes(5)} showAbout={includes(6)} name={field("name")} slogan={field("slogan")} about={field("about")}/>
        {includes(20) && <div id="profile-work"><PortfolioFields gallery={pictures.gallery} rows={setup.works ?? savedWorks} onChange={works => setSetup({ ...setup, works })}/></div>}
        <p className={formStyles.hint}>Fəaliyyət sahələri və portfolio yalnız bu brauzerdə saxlanır.</p>
        {!!options.data?.menu_links.length && <fieldset className={styles.menuOptions}>
          <legend>Biznes səhifəsinin bölmələri</legend>
          {Object.entries(businessMenuLabels).filter(([key]) => hasMenu(key) && options.data?.menu_links.includes(key)).map(([key, label]) => (
            <label key={key}><input type="checkbox" checked={menuLinks.includes(key)} onChange={event => {
              const checked = event.target.checked;
              setMenuLinks(current => checked ? [...current, key] : current.filter(item => item !== key));
            }}/>{label}</label>
          ))}
        </fieldset>}
        {primary && includes(44) && <FormNavigation tabs={draft && includes(41) ? [...tabs,{id:"jobs",label:"Vakansiyalar"}] : tabs} suggested={primary} setup={setup} home={home} setSetup={setSetup} setHome={setHome}
          title={data.name || "Biznes səhifəsi"} links={availableLinks} birlik={birlik}/>}
        <h3 id="profile-media">Vizual materiallar</h3>
        {edit && <p className={formStyles.hint}>Yeni şəkilləri burada sınaya bilərsiniz. Dəyişiklik yalnız bu brauzerdə qalır.</p>}{includes(3) && <div className={styles.uploadSection}><strong>Biznes loqosu <em>*</em></strong><div className={styles.logoUpload}><div className={styles.logoSample}>{logo?<img src={logo} alt="Biznes loqosu"/>:<ImageIcon size={28}/>}</div>{uploadBox("logo","Loqo yüklə")}</div>{pictures.logo[0] && <PhotoTools item={pictures.logo[0]} rotation={rotation} disabled={submitting}/>}{resetMedia("logo")}</div>}
        {includes(4) && <div className={styles.uploadSection}><strong>Üz qabığı <small>(istəyə bağlı)</small></strong>{uploadBox("cover","Örtük şəkli yüklə")}{cover&&<div className={styles.coverThumb}><img src={cover} alt="Örtük şəkli"/><button type="button" aria-label="Örtük şəklini sil" onClick={()=>remove("cover",pictures.cover[0])}><Trash2 size={15}/></button></div>}</div>}
        {includes(4) && pictures.cover[0] && <PhotoTools item={pictures.cover[0]} rotation={rotation} disabled={submitting}/>}
        {includes(4) && savedPictures?.cover.length ? resetMedia("cover") : null}
        {allowBrand && <ProfileBrandEditor name={data.name} logo={logo} cover={cover} color={data.profileColor}
          change={profileColor => { showForm(); setData(current => ({ ...current, profileColor })); }}/>}
        {includes(21) && <div className={styles.uploadSection}><strong>Qalereya şəkilləri <em>*</em><span className={styles.count}>{pictures.gallery.length} / {galleryLimit} şəkil</span></strong>{uploadBox("gallery","Şəkil əlavə et")}
          <PhotoGrid items={pictures.gallery} change={gallery => setPictures(current => ({ ...current, gallery }))}
            remove={picture => remove("gallery", picture)} rotation={rotation} disabled={submitting}/>
        </div>}
        {rotation.error && <p role="alert">{rotation.error}</p>}
        {includes(11) && <fieldset className={styles.menuOptions}>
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
        </fieldset>}
        {workDays.length > 0 && <div className={styles.workSchedule}>
          <strong>İş saatları · Bakı vaxtı</strong>
          <p>{draft ? "Günləri seçin və saatları hamısına tətbiq edin." : "İş günləri saxlanır. Saatlar hələlik yalnız bu brauzerdə saxlanır."}</p>
          <ScheduleEditor days={workDays.map(day => day.id)} value={schedule} onChange={setSchedule}/>
          {overlappingDays(selectedDays, schedule).size > 0 && <p role="alert">İş saatları üst-üstə düşür.</p>}
        </div>}
        <h3 id="profile-contact">Əlaqə məlumatları</h3>
        {includes(13) && <label>Əsas telefon <em>*</em>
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
        </label>}
        <label>E-poçt<input type="email" maxLength={150} placeholder="info@example.az" {...field("email")}/></label>
        <label>Mövcud saytınıza link <small>(əlaqə üçün)</small><input type="url" maxLength={250} placeholder="https://example.az" {...field("website")}/></label>
        {includes(14) && <>
          <label>WhatsApp<input type="tel" maxLength={20} placeholder="+994" {...field("whatsapp")}/></label>
          <div className={formStyles.channelActions}>
            {phone && whatsapp?.recipient !== "+" + phone && <button type="button" onClick={() =>
              setData(current => ({ ...current, whatsapp: "+" + phone }))}>Əsas nömrəni istifadə et</button>}
            {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer">WhatsApp-da yoxla ↗</a>}
          </div>
          {data.whatsapp && !whatsapp && <p role="status" className={formStyles.hint}>WhatsApp nömrəsini tam yazın.</p>}
          {!draft && <p className={formStyles.hint}>WhatsApp nömrəsindəki dəyişiklik yalnız bu brauzerdə qalır.</p>}
        </>}
        {allowSocials ? <details className={formStyles.socials}>
          <summary>Sosial şəbəkələr</summary>
          {!draft && <p className={formStyles.hint}>{edit
            ? "LinkedIn və TikTok yalnız bu brauzerdə qalır. Digər keçidləri təsdiqə göndərə bilərsiniz."
            : "Yaradarkən Instagram göndərilir. Digər keçidlər qaralamada qalır."}</p>}
          {networks.map(key => {
            const handle = key === "telegram" && telegramHandle(data[key]);
            const href = key === "telegram" ? handle && "https://t.me/" + handle : socialLink(key, data[key]);
            const suggestion = suggestions.find(item => item.key === key);
            return <div key={key}>
              <label>{socialLabels[key]}<input maxLength={350} placeholder="Profil keçidi və ya istifadəçi adı" {...field(key)}/></label>
              {href && <div className={formStyles.channelActions}><a href={href} target="_blank" rel="noopener noreferrer">{socialLabels[key]} profilini yoxla ↗</a></div>}
              {suggestion && !data[key] && <button type="button" className={formStyles.inlineAction} onClick={() =>
                setData(current => ({ ...current, [key]: suggestion.value }))}>Qaralamadan əlavə et · {suggestion.value}</button>}
            </div>;
          })}
        </details> : <p className={formStyles.hint}>Sosial keçidlər uyğun paketlə açılır. Mövcud hesablar saxlanır.</p>}
        {allowSubdomain && <div className={styles.domainField}>
          <label htmlFor="business-subdomain">Axtar.az-da qısa ünvan {!draft && !unchangedDomain && <em>*</em>}</label>
          <div className={styles.subdomain}>
            <input id="business-subdomain" required={!draft && !unchangedDomain} minLength={5} maxLength={30}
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
        {includes(10) && <section className={styles.addressField} aria-label="Biznesin ünvanı">
          {edit && <p className={formStyles.hint}>Ünvan və xəritə dəyişiklikləri yalnız bu brauzerdə qalır.</p>}
          <AddressPicker key={data.city} confirmPin required={false} address={data.address} coordinates={coordinates} inputId="business-address"
            selectedMessage="Ünvan seçildi." onChange={(address, point) => {
              setData(current => ({ ...current, address }));
              setCoordinates(point);
            }}/>
        </section>}
        <fieldset className={styles.menuOptions}>
          <legend>İmkanlar</legend>
          <label><input type="checkbox" checked={data.delivery} onChange={e => setData({ ...data, delivery: e.target.checked })}/>Çatdırılma</label>
          <label><input type="checkbox" checked={data.credit} onChange={e => setData({ ...data, credit: e.target.checked })}/>Kredit və ya taksit</label>
        </fieldset>
        <div id="profile-extra">
          <BusinessDiscovery enabled={discovery} data={data} rows={blocks.faq}
            onQuestions={faq => setBlocks(current => ({ ...current, faq }))}
            onText={(key, value) => setData(current => ({ ...current, [key]: value }))}/>
          <FormSections gallery={pictures.gallery} branchLimit={branchLimit} ids={draft?.plan.ids} education={areas.some(area => sectorOf(area) === "education")} value={blocks} onChange={setBlocks}/>
        </div>
        <p className={formStyles.hint}>{draft ? "Sınaq rejimidir. Biznes dərc edilmir və ödəniş tutulmur." : edit ? "Dəyişiklikləri yoxlayanda təsdiqə göndərilən və bu brauzerdə qalan sahələri ayrı görəcəksiniz." :
          "Əlavə bölmələr, imkanlar, e-poçt, sayt, WhatsApp və Instagram xaricindəki sosial keçidlər bu brauzerdə saxlanır."}</p>
        {draft && <div className={styles.reviewInfo}><strong>{draft.plan.name} · {period} gün · <IncludedServices plan={draft.plan}/> · {draft.plan.price} ₼</strong></div>}
        {!edit && chosenPlan && price && <div className={styles.reviewInfo}>
          <strong>{planName(chosenPlan)} · {activePeriod} gün · {formatAzn(price)} ₼</strong>
          <p>Növbəti addımda məlumatları yoxlayıb biznesinizi yaradacaqsınız.</p>
          <p>Biznes yoxlanıb təsdiqləndikdən sonra aktivləşir.</p>
        </div>}
        {!draft && !edit && !traceId && (traceError ? <p className={styles.message} role="alert">{traceError} <button type="button" onClick={retryTrace}>Yenidən cəhd et</button></p> : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>)}
        {message && <p className={styles.message} role="status">{message}</p>}
        <button type="submit" className={styles.submit} disabled={submitDisabled}>
          {buttonLabel}<ArrowRight size={17}/>
        </button>
      </form>
      <EditorPreview className={`${styles.panel} ${styles.preview}`} formId="business-editor-form" title={sample ? "Nümunə · Bağ Market" : "Biznesiniz belə görünəcək"}
        openOnMobile={!!draft && previewSample} onStartEditing={sample ? showForm : undefined} submitLabel={buttonLabel} submitDisabled={submitDisabled}>
        {draft && <div className={styles.previewPlan}>{sample && "Nümunə · "}{draft.plan.name} · {period} gün · <IncludedServices plan={draft.plan}/> · {draft.plan.price} ₼</div>}
        {draft && <button type="button" className={styles.sampleButton} data-sample={sample} onClick={sample ? showForm : () => setSample(true)}>
          {sample ? "Öz biznesimə keç" : draft.plan.name + " nümunəsinə bax"}
        </button>}
        <PublicPreview>
          {preview}
        </PublicPreview>
      </EditorPreview>
    </div></div>
    {!draft && !edit && paying && chosenPlan && planPrice(chosenPlan, activePeriod) && <PaymentFlow
      preview={{ itemTitle: data.name.trim(), serviceTitle: `${planName(chosenPlan)} paketi`, days: activePeriod, amountAzn: planPrice(chosenPlan, activePeriod)!, notice: [chosenPlan.notice, "Biznes yaradıldıqdan sonra paketi dərhal və ya «Bizneslərim» bölməsindən daha sonra ödəyə bilərsiniz."].filter(Boolean).join(" ") }}
      prepare={createBusiness} returnUrl="/account/businesses" onClose={closePayment}/>}
  </div>;
}
