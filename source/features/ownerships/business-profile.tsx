"use client";

import type { ContactChannel } from "./trial-page";
import { profileColors } from "./profile-brand";
import { exampleQuery, presentationHref, type ExampleSelection } from "./business-landing-selection";
import { useHybridList } from "@/components/hybrid-list";
import { useActiveOffers } from "./use-active-offers";
import { subdomainPattern } from "./create-fields";
import { businessWebsite } from "./subdomain-policy";
import { useCardAccess } from "./use-card-access";
import { FeaturedBadge } from "@/features/ownerships/featured-badge";

import { CardRegistry } from "./card-registry";
import { ProfileAnalytics } from "./profile-analytics";
import { OwnerViews } from "./business-views";
import { publicViewCount } from "./profile-metrics-counts";
import { usePreviewViews, useProfileMetrics } from "./profile-metrics";
import { SocialChannels } from "./social-channels";
import { businessSocialLinks } from "./social-links";
import { isLocalProfile, type LocalProfile } from "./profile-card-data";
import { ProfileCardButton } from "./profile-card-button";
import { PortfolioClients, Projects } from "./portfolio-sections";
import { publicPortfolio } from "./portfolio";
import { LetterPreviewButton } from "./letter-preview-button";
import { ReferenceLetters, publicLetters } from "./reference-letters";
import { TeamSection } from "./team-section";
import { publicTeam } from "./team-members";
import { BusinessSearch } from "./business-search";
import { introduction, storefrontDefaults, storefrontKey, storefrontListings, storefrontSections } from "./storefront";
import { StorefrontView } from "./storefront-view";
import { businessChatContacts, businessQuestionChannels, businessWhatsApp, telegramHandle, isBirlik, publicBusinessLocation, publicPhones, responseTime } from "./business-contact";
import { BusinessRequestActions } from "./business-request-actions";
import { BusinessMessage } from "./business-message";
import { revealContact, telHref, type RevealedContacts } from "@/features/contact-reveal/reveal-contact";
import { orderedSections, profileTemplate } from "./create-fields";
import { profileTrust } from "./profile-trust";
import { arrangeMenu, menuKey, type MenuSettings } from "./profile-menu";
import { ProfileMenuEditor, useProfileMenu } from "./profile-menu-editor";
import { ActivityCatalog } from "./activity-catalog";
import { SectorSetup } from "./sector-setup";
import { pictureKey } from "./section-options";
import type { Picture } from "./business-form";
import { previewWorks } from "./sector-portfolio";
import { areaTitle, buildActivities, sectorOf, selectedAreas, type Area } from "./sector-selection";
import { initialAreas } from "./business-areas";
import { defaultSector, type Sector } from "./business-activity";
import { MembershipPanel } from "@/app/ownerships/birlik/membership-panel";
import { ProfileSections } from "./profile-sections";
import type { BlogPost } from "@/features/posts/api";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight, Check, Globe, Grid2X2, House,
  ChartColumn, Pencil, ChevronLeft, ChevronRight, Expand, Eye, Mail, MessageCircle, Phone, Plus, Share, X,
} from "lucide-react";
import type { AdType } from "@/features/listings/ad-types";
import { ImageViewer } from "@/components/image-viewer";
import { useBusinessFollow } from "./use-business-follow";
import { isFeaturedBusiness } from "./featured-business";
import { BusinessLocation } from "./business-location";
import { businessSchedule } from "./business-schedule";
import { BusinessHours } from "./business-hours";
import type { getOwnershipOffers, Ownership } from "./api";
import { BusinessListingGrid } from "./business-listing-grid";
import { upcomingGroups } from "./course-groups";
import styles from "./business-profile.module.css";

const typeLabels: Record<AdType, string> = { offer: "Təklif edilir", wanted: "Axtarılır", lost: "İtkin" };

function displayPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.replace(/^(994|0)(\d{2})(\d{3})(\d{2})(\d{2})$/, (_, prefix, code, first, second, third) =>
    `${prefix === "994" ? "+994 " : "0"}${code} ${first} ${second} ${third}`);
}

const socialLabels = { instagram: "Instagram", tiktok: "TikTok", linkedin: "LinkedIn", facebook: "Facebook", x: "X", youtube: "YouTube" } as const;

/** api social key -> the label SocialChannels shows (and the profile metrics count) */
function socialLabel(key: string) {
  return Object.hasOwn(socialLabels, key) ? socialLabels[key as keyof typeof socialLabels] : undefined;
}

function webHref(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return undefined;
  }
}

const emptyDirectory: NonNullable<Awaited<ReturnType<typeof getOwnershipOffers>>>["contacts"] = [];

// Illustrate customer actions without creating a checkout, order or enquiry.
function PreviewActions({ ids }: { ids: ReadonlySet<number> }) {
  const actions = [
    [50, "Qeydiyyat"], [51, "Görüş vaxtı seç"], [52, "Yer ayır"],
    [62, "Səbət"], [63, "Kartla ödə"], [64, "PDF kataloq"],
  ] as const;
  const available = actions.filter(([id]) => ids.has(id));
  if (!available.length) return null;
  return <div className={styles.previewActions} aria-label="Sınaq düymələri">
    {available.map(([id, label]) => <button type="button" disabled key={id}>{label}</button>)}
  </div>;
}

export function BusinessProfile({ trialPage, setup, profileColor, draftHome, menuPreview = false, example, draft = false, draftFeatures, localProfile, customCover, homeContent, draftTabs, renderDraftTab, draftGallery, draftQuestions, draftPortfolio, ownerPreview, business, offers, listingViews, query, page, categories, categoryId, adType, preview: sample, posts }: {
  trialPage?: {
    id: string; views: number; following: boolean; message: () => void; slots: Record<string,React.ReactNode>;
    contact: (channel: ContactChannel) => void;
    actions: React.ReactNode; record: (type: "follow" | "click" | "reveal") => void;
  };
  setup?: MenuSettings;
  profileColor?: string;
  draftHome?: MenuSettings;
  menuPreview?: boolean;
  example?: ExampleSelection;
  draft?: boolean;
  draftFeatures?: ReadonlySet<number>;
  localProfile?: LocalProfile;
  customCover?: { image: string; brand?: React.ReactNode; logo?: React.ReactNode; academy?: boolean };
  homeContent?: React.ReactNode;
  draftTabs?: {id: string; label: string; count?: number}[];
  renderDraftTab?: (active: string) => React.ReactNode;
  draftGallery?: Picture[];
  draftQuestions?: React.ReactNode;
  draftPortfolio?: React.ReactNode;
  ownerPreview?: boolean;
  preview: boolean;
  posts: BlogPost[];
  business: Ownership;
  offers: Awaited<ReturnType<typeof getOwnershipOffers>> | null;
  listingViews?: number | null;
  query: string;
  page: number;
  categories: { id: number; title: string; count?: number }[];
  categoryId?: number;
  adType?: AdType;
}) {
  const access = useCardAccess(business, ownerPreview);
  const demoOwner = access.demo;
  const [guestView, setGuestView] = useState(false);
  // The development example can only edit a separate local menu. It grants no account privileges.
  const storageKey = draft ? undefined : menuKey(business.id, access.ownerId, menuPreview);
  const storedMenu = useProfileMenu(storageKey);
  const menuSettings = draft && setup ? setup : initialAreas(business, storedMenu);
  const asGuest = Boolean(access.allowed || menuPreview) && guestView;
  const managing = !draft && access.allowed && !asGuest;
  useEffect(() => setGuestView(false), [business.id, access.ownerId]);
  const { saved: following, busy: followPending, toggle: toggleFollowing, href: profileHref } = useBusinessFollow(
    business, business.main_image_full || business.main_image || business.cover_image_full || business.cover_image,
    draft ? localProfile : undefined,
  );
  const [active, setActive] = useState("home");
  const menu = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const avatar = [business.main_image_full, business.main_image].find(src => src && !failedImages.includes(src));
  const enabled = (key: string) => business.active_menu_links?.includes(key) !== false;
  const gallery = enabled("gallery")
    ? [...new Set((business.images_full?.length ? business.images_full : business.images) || [])].filter(src => src && !failedImages.includes(src))
    : [];
  const cover = [customCover?.image, business.cover_image_full, business.cover_image].find(src => src && !failedImages.includes(src));
  const coverBrand = customCover && cover === customCover.image ? customCover.brand : undefined;
  const artwork = cover || gallery[0];
  const backdrop = artwork || avatar;
  const previewImages = [...new Set([...(artwork ? [artwork] : []), ...gallery])];
  // The public api hides the number, the social accounts and WhatsApp: the owner gets the number from the account api,
  // visitors get all of them at once from "göstər" (contacts/reveal: encrypted, a reCAPTCHA when someone opens too many)
  const [revealedContacts, setRevealedContacts] = useState<RevealedContacts>();
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  useEffect(() => { setRevealedContacts(undefined); setPhoneError(""); }, [business.id]);
  const revealedPhone = revealedContacts?.phones[0]?.number ?? "";
  const phone = business.mobile_number?.trim() || access.mobile || revealedPhone;
  const digits = phone.replace(/\D/g, "");
  const phoneHref = digits ? `tel:${phone.startsWith("+") || digits.startsWith("994") ? "+" : ""}${digits}` : "";
  const hiddenPhone = !phoneHref && business.has_phone === true && business.id > 0 && !draft && !sample;
  const metrics = useProfileMetrics(business, demoOwner, listingViews ?? offers?.listingViews, draft || access.checking);
  const local = draft && isLocalProfile(business, localProfile);
  const previewViews = usePreviewViews(local ? localProfile : undefined);
  const viewSource = !previewViews && metrics.totalViews === null
    ? metrics.views !== null ? "Profilə" : metrics.listingViews !== null ? "Elanlara" : ""
    : "";
  const viewCount = trialPage ? { text: trialPage.views + " baxış", explanation: "Profil və elan baxışlarının cəmi" } : previewViews ?? publicViewCount(metrics) ?? (
    draft ? null : { text: "—", explanation: "Baxış sayı hazırda məlum deyil." }
  );
  const [revealed, setRevealed] = useState<string[]>([]);
  function phoneAction(href: string, label = "Telefon", sticky = false) {
    const shown = revealed.includes(href);
    const number = displayPhone(href.slice(4));
    const icon = <Phone size={18} aria-hidden="true"/>;
    const text = shown ? number : "Nömrəni göstər";
    if (sticky) return <a key={href} href={href} onClick={() => trialPage ? trialPage.record("click") : metrics.record("click")}>{icon}Zəng et</a>;
    const content = <>{icon}<span>{label}<strong>{text}</strong></span></>;
    const className = styles.fact;
    return shown
      ? <a key={href} className={className} href={href} aria-label={label + " · Zəng et " + number}
          onClick={() => trialPage ? trialPage.record("click") : metrics.record("click")}>{content}</a>
      : <button key={href} type="button" className={className} aria-label={label + " · Nömrəni göstər"}
          onClick={() => { setRevealed(current => [...current, href]); if (trialPage) trialPage.record("reveal"); else metrics.record("reveal"); }}>{content}</button>;
  }
  /** Loads the number, social accounts and WhatsApp of the business (one reveal opens all of them) */
  async function loadContacts() {
    if (revealedContacts) return revealedContacts;
    if (phoneBusy) return;
    setPhoneBusy(true);
    setPhoneError("");
    const result = await revealContact("ownership", business.id);
    setPhoneBusy(false);
    if ("error" in result) {
      setPhoneError(result.error);
      setNotice(result.error);
      return;
    }
    setRevealedContacts(result);
    if (result.phones[0]) setRevealed(current => [...current, telHref(result.phones[0])]);
    return result;
  }
  async function loadPhone(call: boolean) {
    const result = await loadContacts();
    if (!result) return;
    if (!result.phones[0]) return setPhoneError("Nömrə tapılmadı.");
    const href = telHref(result.phones[0]);
    metrics.record(call ? "click" : "reveal");
    if (call && href) window.location.href = href;
  }
  /**
   * A hidden social account / WhatsApp / Telegram: the tab is opened at the click (a popup opened after the answer
   * would be blocked), the address is set once the contacts are loaded
   */
  async function openHidden(channel: string) {
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    const result = await loadContacts();
    const merged = result && { ...business, socials: { ...business.socials, ...result.socials }, whatsapp: result.whatsapp };
    const href = !merged ? undefined
      : channel === "whatsapp" || channel === "telegram"
        ? businessQuestionChannels(merged).find(item => item.label.toLowerCase() === channel)?.href
        : businessSocialLinks(merged.socials).find(item => item.label.toLowerCase() === channel)?.href;
    if (!tab) {
      if (href) window.location.href = href;
      return;
    }
    if (!href) return tab.close();
    tab.location.href = href;
    const label = channel === "whatsapp" || channel === "telegram" ? channel : socialLabel(channel);
    if (label) metrics.record(label);
  }
  /** The main number: as before when it is known, otherwise a button that loads it */
  function mainPhoneAction(sticky = false) {
    if (phoneHref) return phoneAction(phoneHref, "Telefon", sticky);
    if (!hiddenPhone) return null;
    const icon = <Phone size={18} aria-hidden="true"/>;
    if (sticky) return <button key="phone" type="button" disabled={phoneBusy} onClick={() => void loadPhone(true)}>{icon}Zəng et</button>;
    return <button key="phone" type="button" className={styles.fact} disabled={phoneBusy} aria-busy={phoneBusy}
      aria-label="Telefon · Nömrəni göstər" onClick={() => void loadPhone(false)}>
      {icon}<span>Telefon<strong>{phoneError || "Nömrəni göstər"}</strong></span>
    </button>;
  }
  // The owner's vizit card keeps the number the public profile no longer carries
  const cardBusiness = access.mobile && !business.mobile_number ? { ...business, mobile_number: access.mobile } : business;
  // After "göstər" the revealed accounts take the place of the hidden ones
  const shownBusiness = revealedContacts
    ? { ...business, socials: { ...business.socials, ...revealedContacts.socials }, whatsapp: revealedContacts.whatsapp }
    : business;
  const socials = businessSocialLinks(shownBusiness.socials);
  const hiddenChannels = revealedContacts || draft || sample ? [] : (business.contact_channels ?? []);
  const hiddenSocials = hiddenChannels.flatMap(channel => { const label = socialLabel(channel); return label ? [label] : []; });
  const revealSocial = (label: string) => void openHidden(label.toLowerCase());
  const hiddenQuestions = hiddenChannels.filter(channel => channel === "whatsapp" || channel === "telegram");
  const draftDomain = draft && draftFeatures?.has(69) && business.subdomain && subdomainPattern.test(business.subdomain) && business.subdomain;
  const storefrontHref = webHref(businessWebsite(business));
  const siteName = storefrontHref && new URL(storefrontHref).hostname.replace(/^www\./, "");
  const description = business.description?.replace(/<[^>]*>/g, "").trim();
  const offersEnabled = Boolean(offers) || (!draft && enabled("products"));
  const contacts = businessChatContacts(business.id, offers?.contacts ?? []);
  const { cards, discounts, now, catalog } = useActiveOffers(offers);
  const upcoming = upcomingGroups(offers?.groups ?? [], now);
  const visibleGroups = upcomingGroups(upcoming, now, menuSettings.hidden);
  const included = (id: number) => !draft || !draftFeatures || draftFeatures.has(id);
  const showCards = (local || business.status === "active") && included(30);
  const questions = businessQuestionChannels(shownBusiness);
  const localChannel = draft && business.id === 0 && businessWhatsApp(business.whatsapp);
  const telegram = draft && business.id === 0 && telegramHandle(business.socials?.telegram);
  if (telegram) questions.push({ businessId: business.id, label: "Telegram", recipient: "@" + telegram, href: "https://t.me/" + telegram });
  if (localChannel) questions.push({ businessId: business.id, ...localChannel });
  const whatsapp = questions.find(channel => channel.label === "WhatsApp")?.href;
  const atHome = active === "home";
  const { limit, controls } = useHybridList({
    scope: JSON.stringify(["business", business.id, query, categoryId, adType]),
    available: cards.length,
    total: offers?.total ?? 0,
    nextPage: offers && page < offers.lastPage ? page + 1 : undefined,
    enabled: active === "inventory",
  });
  const [clientId, setClientId] = useState<number>();
  const published = publicPortfolio(business);
  const portfolio = previewWorks(published, menuSettings.works, draft && draftGallery ?
    new Map(draftGallery.map(item => [pictureKey(item), item.url])) : undefined);
  const hasTeam = enabled("about") && publicTeam(business).length > 0;
  const showAbout = enabled("about") && Boolean(description);
  const letters = enabled("portfolio") ? publicLetters(business.id, business.reference_letters) : [];
  const localPortfolio = local && draftPortfolio;
  const showPortfolio = Boolean(menuSettings.works?.length && portfolio.projects.length)
    || (enabled("portfolio") && Boolean(localPortfolio || portfolio.clients.length || portfolio.projects.length || letters.length));
  const phones = publicPhones(business);
  const median = responseTime(business.response_stats);
  const hasContacts = Boolean(contacts.length || business.status === "active" || phones.length || phoneHref || hiddenPhone || business.address?.trim() || storefrontHref || socials.length || questions.length || hiddenChannels.length);
  const trust = profileTrust(business);
  const birlik = isBirlik(business) || (local && localProfile === "birlik");
  const suggested = birlik ? "association" : defaultSector(business);
  const areas = selectedAreas(menuSettings, suggested);
  const sector = sectorOf(areas[0]);
  const education = areas.some(area => sectorOf(area) === "education");
  const directory = offers?.contacts ?? emptyDirectory;
  const activity = {
    catalog: catalog.length > 0,
    groups: visibleGroups.length > 0,
    trainers: directory.some(item => offers?.courses[item.id]?.trainer),
    courses: offers?.courses,
    team: hasTeam,
    birlik,
  };
  const teamInAbout = (field: Sector) => hasTeam && (field === "general" || (field === "education" && activity.trainers));
  const activities = buildActivities(areas, catalog, activity);
  const availableSections = (selection: Area[], editing = false) => {
    const field = sectorOf(selection[0]);
    const rows = editing ? buildActivities(selection, catalog, activity, true) : activities;
    return orderedSections([
      { id: "home", label: "Ana səhifə" },
      { id: "inventory", label: "Elanlar", visible: offersEnabled && (field === "general" || rows.needsInventory) && (catalog.length > 0 || Boolean(query || adType || categoryId)) },
      ...rows.items,
      { id: "contact", label: "Əlaqə", visible: hasContacts },
      { id: "discounts", label: "Kampaniyalar", count: discounts.length || undefined, visible: Boolean(discounts.length || sample) },
      { id: "about", label: "Haqqımızda", visible: showAbout || teamInAbout(field) },
      { id: "portfolio", label: field === "association" && !portfolio.projects.length && !letters.length ? "Tərəfdaşlar" : "Portfolio", visible: showPortfolio },
      { id: "gallery", label: "Qalereya", count: gallery.length, visible: !showPortfolio && gallery.length > 0 },
      { id: "ratings", label: "Rəylər", visible: included(22) && (sample || business.status === "active") },
      { id: "posts", label: "Bloqlar", visible: enabled("blog") && Boolean(posts.length || sample) },
      { id: "branches", label: "Filiallar", visible: sample || (enabled("branches") && trust.locations.length > 0) },
    ].filter(section => !("visible" in section) || section.visible !== false));
  };
  const extraTabs = draft ? draftTabs ?? [] : [];
  const replaced = new Set(extraTabs.map(tab => tab.id));
  const sections = arrangeMenu([...availableSections(areas).filter(tab => !replaced.has(tab.id)), ...extraTabs], menuSettings);
  const activeCatalog = activities.catalogs.get(active);
  const currentLabel = sections.find(section => section.id === active)?.label;
  const hasSection = (id: string) => sections.some(section => section.id === id);
  const showContact = hasSection("contact");
  const catalogSection = sections.find(section => ["membership", "inventory"].includes(section.id) || activities.catalogs.has(section.id))?.id;
  const association = birlik && areas.some(area => sectorOf(area) === "association");
  const homeKey = storefrontKey(storageKey);
  const defaults = storefrontDefaults(association, menuSettings.hidden.includes("offers"));
  const storedHome = useProfileMenu(homeKey, defaults, !menuPreview && access.ownerId
    ? { businessId: business.id, ownerId: access.ownerId, contacts: directory } : undefined);
  const homeSettings = draft && draftHome ? draftHome : storedHome;
  const intro = showAbout ? introduction(description) : "";
  const homeListings = storefrontListings(catalog, discounts, visibleGroups, homeSettings, business.showcase_product_ids);
  const initialPicks = storefrontListings(catalog, discounts, visibleGroups, defaults, business.showcase_product_ids).featured;
  const publicLocation = publicBusinessLocation(business);
  const homeBlocks = storefrontSections({
    intro: !!intro, featured: !!trialPage?.slots.featured || catalog.length > 0, education, membership: association,
    groups: education && visibleGroups.length > 0, discounts: !!trialPage?.slots.discounts || discounts.length > 0,
    portfolio: showPortfolio && Boolean(localPortfolio || portfolio.clients.length || portfolio.projects.length),
    reviews: !!trialPage?.slots.ratings || trust.reviews.length > 0, gallery: gallery.length > 0, posts: !!trialPage?.slots.posts || (enabled("blog") && posts.length > 0),
    contact: Boolean(publicLocation.address?.trim() || publicLocation.city?.title?.trim() || businessSchedule(publicLocation, new Date(offers?.asOf ?? 0))),
  }, homeSettings);
  // Statistics belong to the private management toolbar, not the public menu.
  const sectionIds = sections.map(section => section.id).join(",") + (demoOwner && managing ? ",statistics" : "");
  const offersHref = (category?: number, type: AdType | null = adType ?? null, term = query) => {
    const params = example ? exampleQuery(example) : new URLSearchParams();
    if (menuPreview) params.set("preview", "bolmeler");
    if (sample) params.set("preview", "biznes");
    if (demoOwner) params.set("preview", "owner");
    if (term) params.set("q", term);
    if (type) params.set("ad_type", type);
    if (category) params.set("category_id", String(category));
    return `${profileHref}${params.size ? `?${params}` : ""}#business-offers`;
  };

  // Embedded editor previews must not change the host page's hash or scroll position.
  const embeddedDraft = draft && !local && !trialPage;
  useEffect(() => {
    if (embeddedDraft && !sectionIds.split(",").includes(active)) setActive("home");
  }, [embeddedDraft, sectionIds, active]);
  useEffect(() => {
    if (embeddedDraft) return;
    function syncSection() {
      const id = window.location.hash.replace(/^#business-/, "");
      const allowed = sectionIds.split(",");
      const requested = id === "offers" || (!id && (query || categoryId || adType || page > 1));
      const target = requested ? catalogSection ?? "home" :
        id === "gallery" && allowed.includes("portfolio") ? "portfolio" : id;
      const selected = allowed.includes(target) ? target : "home";
      setClientId(undefined);
      if (id === "statistics" && access.checking) return;
      if (id && id !== selected && id !== "offers") window.history.replaceState(null, "", `#business-${selected}`);
      setActive(selected);
    }
    syncSection();
    window.addEventListener("hashchange", syncSection);
    return () => window.removeEventListener("hashchange", syncSection);
  }, [embeddedDraft, business.id, sectionIds, query, adType, categoryId, access.checking, page, catalogSection]);

  function selectSection(id: string) {
    if (embeddedDraft) {
      setActive(id);
      const nav = menu.current;
      if (nav && nav.ownerDocument !== document) nav.ownerDocument.defaultView?.scrollBy(0, nav.getBoundingClientRect().top);
      return;
    }
    setClientId(undefined);
    window.history.replaceState(null, "", `#business-${id}`);
    if (id === active) alignPanel();
    setActive(id);
  }

  function scrollBehavior() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  }

  function alignPanel() {
    if (!content.current) return;
    const tabs = menu.current;
    const stickyHeight = tabs ? tabs.offsetHeight + (parseFloat(getComputedStyle(tabs).top) || 0) : 0;
    const top = window.scrollY + content.current.getBoundingClientRect().top - stickyHeight;
    window.scrollTo({ top, behavior: scrollBehavior() });
  }

  // Wait for the selected view to mount, including direct #business-… links.
  useEffect(() => {
    if (embeddedDraft) return;
    if (active === "home" && !["#business-home", "#business-offers"].includes(window.location.hash)) return;
    const frame = requestAnimationFrame(alignPanel);
    return () => cancelAnimationFrame(frame);
  }, [embeddedDraft, active, business.id, query, categoryId, adType]);

  useEffect(() => {
    const link = menu.current?.querySelector<HTMLElement>("[aria-current]");
    const row = link?.parentElement;
    if (!link || !row) return;
    if (row.scrollWidth > row.clientWidth) {
      row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
    }
    const markEdges = () => {
      row.style.setProperty("--left-fade", row.scrollLeft > 1 ? "22px" : "0px");
      row.style.setProperty("--right-fade", row.scrollLeft + row.clientWidth < row.scrollWidth - 1 ? "22px" : "0px");
    };
    markEdges();
    row.addEventListener("scroll", markEdges, { passive: true });
    window.addEventListener("resize", markEdges);
    return () => {
      row.removeEventListener("scroll", markEdges);
      window.removeEventListener("resize", markEdges);
    };
  }, [active, sectionIds]);

  function imageFailed(src: string) {
    setFailedImages(current => current.includes(src) ? current : [...current, src]);
  }

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function share() {
    const url = trialPage ? location.origin + location.pathname : draft && (homeContent || local) ? window.location.href : new URL(profileHref, window.location.origin).href;
    const trialNote = "Sınaq keçidi yalnız bu brauzerdə və bu hesabda açılır.";
    const copied = trialPage ? "Keçid kopyalandı. " + trialNote : "Keçid kopyalandı.";
    try {
      if (navigator.share) {
        await navigator.share({ title: business.title, text: trialPage ? business.title + " · " + trialNote : business.title, url });
      } else { await navigator.clipboard.writeText(url); setNotice(copied); }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try { await navigator.clipboard.writeText(url); setNotice(copied); }
      catch { setNotice("Paylaşım tamamlanmadı."); }
    }
  }

  const showFollowing = trialPage?.following ?? (following && !asGuest);
  const recordContact = trialPage?.contact ?? metrics.record;
  const messageAction = (localChannel || business.status === "active") && (
    <BusinessMessage trialMessage={trialPage?.message} business={business} whatsapp={whatsapp}
      revealWhatsApp={hiddenQuestions.includes("whatsapp") ? () => void openHidden("whatsapp") : undefined}
      busy={phoneBusy} onContact={recordContact} showContacts={showContact ? () => selectSection("contact") : undefined}
      onPreview={asGuest ? () => setNotice("Qonaq önbaxışında mesaj göndərilmir.") : undefined}/>
  );

  const editSections = storageKey && !asGuest && (managing || menuPreview);
  const academyCover = customCover?.academy && cover === customCover.image;
  const colors = draft && (!draftFeatures || draftFeatures.has(77)) ? profileColors(profileColor) : undefined;
  return <div className={styles.screen} style={colors as React.CSSProperties} data-company-style={colors ? true : undefined}
    data-academy-cover={academyCover || undefined} data-layout={profileTemplate(business.template).layout} data-business-profile>
    {example && <div className={styles.presentationBar}>
      <Link href={presentationHref(example)} replace>
        <ChevronLeft size={19} aria-hidden="true"/>Biznes səhifəsi yaratmağa qayıt
      </Link>
    </div>}
    <header>
      <div className={styles.cover} data-branded-cover={coverBrand ? true : undefined}>
        {backdrop && (!colors || artwork) && <div className={styles.backdrop} data-cover={Boolean(cover)} aria-hidden="true">
          {!cover && <img className={styles.ambient} src={backdrop} alt="" onError={() => imageFailed(backdrop)}/>}
          {artwork && (coverBrand || academyCover
            ? <Image fill className={styles.artwork} src={artwork} alt="" sizes="100vw" loading="eager" onError={() => imageFailed(artwork)}/>
            : <img className={styles.artwork} src={artwork} alt="" onError={() => imageFailed(artwork)}/>)}
          {coverBrand}
        </div>}
        {academyCover && <div className={styles.coverIntro}>
          <p>AveoAcademy</p>
          <span>Peşəkar təlim proqramları</span>
          {catalogSection && <button type="button" onClick={() => selectSection(catalogSection)}>
            Proqramlara bax <ChevronRight size={16} aria-hidden="true"/>
          </button>}
        </div>}
        <div className={styles.topbar}>
          {!example && (
            <Link href="/" aria-label="Axtar.az ana səhifəsinə qayıt" title="Ana səhifə">
              <ChevronLeft size={24} aria-hidden="true"/>
            </Link>
          )}
          <div>
            {artwork && <button className={styles.expandCover} type="button" aria-label="Üz qabığını böyüt" title="Üz qabığını böyüt" onClick={() => setPreview(artwork)}>
              <Expand size={20} aria-hidden="true"/>
            </button>}
            {included(16) && <button type="button" onClick={share} aria-label="Biznesi paylaş" title="Biznesi paylaş"><Share size={20} aria-hidden="true"/></button>}
          </div>
        </div>
      </div>
      <div className={styles.profile}>
        {asGuest && <div className={styles.guestBar}>
          <span>Qonaq görünüşü</span>
          <button type="button" onClick={() => setGuestView(false)}>İdarəetməyə qayıt <X size={16} aria-hidden="true"/></button>
        </div>}
        <div className={styles.identity}>
          <div className={styles.logo}>
            {customCover?.logo ?? (avatar ? <img src={avatar} alt={`${business.title} loqosu`} onError={() => imageFailed(avatar)}/> : <span>{business.title[0]}</span>)}
            {isFeaturedBusiness(business) && <FeaturedBadge/>}
          </div>
          <div className={styles.intro}>
            {draft && !trialPage && (homeContent || local) && <p className={styles.eyebrow}>Premium · Önbaxış</p>}
            {(menuSettings.areas?.length || business.category?.title) && <p className={styles.eyebrow}>
              {menuSettings.areas?.length ? areas.map(areaTitle).join(" · ") : business.category?.title}
            </p>}
            <h1>{business.title}</h1>
            {draftDomain && <p className={styles.slogan}>{draftDomain}.axtar.az · Önbaxış</p>}
            {median && <p className={styles.slogan}>Tipik cavab müddəti · {median}</p>}
            {business.slogan?.trim() && <p className={styles.slogan}>{business.slogan}</p>}
            {managing && viewCount ? <OwnerViews key={access.ownerId} businessId={business.id} name={business.title}
              label={[viewSource, viewCount.text].filter(Boolean).join(" ")} counts={metrics} inventory={directory} expected={business.products_count}/>
              : viewCount && <p className={styles.views} title={viewCount.explanation}>
              <Eye size={15} aria-hidden="true"/>
              <span aria-hidden="true">{viewSource && viewSource + " "}{viewCount.text}{viewSource && " baxış"}</span>
              <span className="sr-only">{viewCount.explanation}</span>
            </p>}
          </div>
          {showCards && <div className={styles.quickCards}>
            <ProfileCardButton trialId={trialPage?.id} displayOnly={!trialPage && draft && !!draftFeatures} business={cardBusiness} localProfile={localProfile} mode="public" demoOwner={demoOwner} onDownload={() => metrics.record("download")}/>
            <ProfileCardButton trialId={trialPage?.id} displayOnly={!trialPage && draft && !!draftFeatures} business={cardBusiness} localProfile={localProfile} mode="qr" compactOnMobile demoOwner={demoOwner} onDownload={() => metrics.record("download")}/>
          </div>}
          {managing ? <div className={styles.manage}>
            <Link href={"/ownerships/create/details?edit=" + business.id}><Pencil size={16}/>Redaktə et</Link>
            <button type="button" onClick={() => {
              if (active === "statistics") window.history.replaceState(window.history.state, "", location.pathname + location.search);
              setGuestView(true);
            }}><Eye size={16} aria-hidden="true"/>Qonaq kimi bax</button>
            {demoOwner ? <button type="button" aria-pressed={active === "statistics"} onClick={() => selectSection("statistics")}><ChartColumn size={17}/>Statistika</button> :
              <Link href="/account/statistics"><ChartColumn size={17}/>Statistika</Link>}
          </div> : <div className={styles.actions}>
            {messageAction}
            {included(16) && <button className={styles.follow} type="button" title={local ? "Yalnız bu brauzerdə" : asGuest ? "Qonaq önbaxışı" : "Seçilmiş bizneslər siyahısı"}
              disabled={!trialPage && (followPending || access.checking)} onClick={event => {
              if (trialPage) trialPage.record("follow");
              else if (asGuest) setNotice("Bu düymə müştərilər üçündür. Öz biznesinizi izləyə bilməzsiniz.");
              else if (local) {
                void toggleFollowing().then(ok => setNotice(ok ? "Sınaq seçimi yalnız bu brauzerdə saxlanılır." : "Seçimi saxlamaq mümkün olmadı."));
              } else {
                if (!following) metrics.record("follow");
                void toggleFollowing(event);
              }
            }} aria-pressed={showFollowing}>
              {showFollowing ? <Check size={16}/> : <Plus size={16}/>}{showFollowing ? "İzlənir" : "İzlə"}
            </button>}
          </div>}
        </div>
        {active !== "contact" && <div className={styles.info} data-trial={trialPage ? true : undefined}>
          <BusinessLocation business={business}/>
          <BusinessHours business={business}/>
          {mainPhoneAction()}
          {storefrontHref && <a className={styles.fact} href={storefrontHref} onClick={() => metrics.record("website")} target="_blank" rel="noopener noreferrer">
            <Globe size={18}/><span>Veb-sayt<strong>{siteName}<ArrowUpRight size={14}/></strong></span>
          </a>}
        </div>}
        {active !== "contact" && <SocialChannels compact links={socials} hidden={hiddenSocials} onReveal={revealSocial} onVisit={metrics.record}/>}
        {editSections && <div className={styles.sectionTools}>
          <SectorSetup key={"setup-" + storageKey} storageKey={storageKey} settings={menuSettings} title={business.title} suggested={suggested} portfolio={published}/>
          <ProfileMenuEditor key={storageKey} storageKey={storageKey} businessTitle={business.title}
            available={field => availableSections(field, true)} groups={upcoming}
            suggested={suggested} settings={menuSettings} onSaved={() => setNotice("Bölmələr yadda saxlanıldı.")}/>
          {homeKey && homeBlocks.available.length > 0 && <ProfileMenuEditor key={homeKey} storageKey={homeKey}
            businessTitle={business.title} home={{ catalog, featured: initialPicks, defaults }}
            available={() => homeBlocks.available} groups={[]} suggested={sector} settings={homeSettings}
            onSaved={() => { setNotice("Vitrin yadda saxlanıldı."); selectSection("home"); }}/>}
          {menuPreview && !managing && <button type="button" onClick={() => setGuestView(true)}>
            <Eye size={16} aria-hidden="true"/>Qonaq kimi bax
          </button>}
        </div>}
      </div>
    </header>

    {trialPage ? trialPage.actions : (local || draftFeatures || (!draft && !sample && !access.checking && !access.failed)) &&
      <BusinessRequestActions business={business} catalog={catalog} ids={draftFeatures}
        simulation={draft || asGuest} ownerId={managing ? access.ownerId : undefined}/>}
    {!trialPage && draft && draftFeatures && <PreviewActions ids={draftFeatures}/>}
    {sections.length > 1 && <nav ref={menu} className={styles.tabs} aria-label="Biznes bölmələri">
      <div>
        {sections.map(({ id, label, count }) => <a key={id} href={`#business-${id}`} aria-label={label} aria-current={active === id ? "location" : undefined}
          onClick={event => {
            if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            selectSection(id);
          }}>
          {id === "home" ? <><House size={18}/><span>{label}</span></> : label}
          {count !== undefined && <small>{count}</small>}
        </a>)}
      </div>
    </nav>}

    <div id="business-home" ref={content} className={styles.content} data-panel={!atHome || undefined}>
      {sample && <p className={styles.previewNotice}>Yerli önizləmə · Nümunə kimi işarələnən məlumatlar biznesə aid deyil.</p>}
      {!replaced.has("inventory") && active === "inventory" && hasSection("inventory") && <section id="business-inventory" className={styles.section}>
        <div className={styles.offersHead}>
          <h2 aria-live="polite">{offers ? `${offers.total} elan` : "Elanlar"}</h2>
          <BusinessSearch query={query} href={term => offersHref(categoryId, adType, term)}
            onSearch={() => setActive("inventory")}/>
        </div>
        {((offers?.types.length ?? 0) > 1 || adType) && <nav className={styles.types} aria-label="Elan növü">
          <Link replace href={offersHref(categoryId, null)} aria-current={!adType ? "page" : undefined}>Hamısı</Link>
          {offers?.types.map(type => <Link key={type} replace href={offersHref(categoryId, type)}
            aria-current={adType === type ? "page" : undefined}>{typeLabels[type]} ({offers?.typeCounts.get(type) ?? 0})</Link>)}
        </nav>}
        {(categories.length > 1 || categoryId) && <nav className={styles.categories} aria-label="Elan kateqoriyaları">
          <Link replace href={offersHref()} aria-current={!categoryId ? "page" : undefined}>
            <Grid2X2 size={15} aria-hidden="true"/> {(offers?.types.length ?? 0) > 1 || adType ? "Bütün kateqoriyalar" : "Hamısı"}
          </Link>
          {categories.map(category => (
            <Link key={category.id} replace href={offersHref(category.id)} prefetch={false} aria-current={categoryId === category.id ? "page" : undefined}>
              {category.title} {category.count !== undefined && `(${category.count})`}
            </Link>
          ))}
        </nav>}
        {(query || adType || categoryId) && <nav className={styles.categories} aria-label="Biznes axtarışı">
          {query && <span>{business.title} üzrə axtarış</span>}
          <Link replace href={offersHref(undefined, null, "")}>Filtrləri sıfırla</Link>
        </nav>}
        <BusinessListingGrid items={cards.slice(0, limit)} profileId={business.id}/>
        {controls}
        {!cards.length && <p className={styles.empty} role="status">
          {!offers ? "Elanlar yüklənmədi." : offers.count ? "Uyğun elan tapılmadı." : "Bu biznesin hazırda aktiv elanı yoxdur."}
          {offers?.count === 0 && showContact && <a href="#business-contact">Əlaqə məlumatları</a>}
        </p>}
      </section>}
      {atHome && homeContent}
      {atHome && <StorefrontView slots={trialPage?.slots} blocks={homeBlocks.visible} sections={sections} business={business}
        intro={intro} featured={homeListings.featured} discounts={homeListings.discounts} catalogCount={catalog.length}
        groups={visibleGroups} portfolio={portfolio} partners={localPortfolio || undefined} reviews={trust.reviews}
        posts={posts} gallery={gallery} open={selectSection} preview={setPreview}/>}
      {draft && atHome && draftQuestions}
      {currentLabel && replaced.has(active) && <section className={styles.section}>{renderDraftTab?.(active)}</section>}
      {currentLabel && !replaced.has(active) && (active === "membership" || active === "events") && <section id={`business-${active}`} className={styles.section}>
        <h2>{currentLabel}</h2>
        <MembershipPanel active={active} contact={showContact}/>
      </section>}
      {currentLabel && offers && (activeCatalog || active === "schedule" || active === "trainers") &&
        <section id={`business-${active}`} className={styles.section}>
          <h2>{currentLabel}{activeCatalog && <span>{activeCatalog.cards.length}</span>}</h2>
          <ActivityCatalog key={active + sector} active={activeCatalog ? "catalog" : active} business={business} contacts={directory}
            catalog={activeCatalog?.cards ?? catalog} groups={visibleGroups} courses={offers.courses} education={activeCatalog?.field === "education"}/>
        </section>}
      {currentLabel && !replaced.has(active) && active === "team" && <section id="business-team" className={styles.section}>
        <TeamSection business={business} title={currentLabel}/>
      </section>}
      <ProfileSections trust={trust} active={replaced.has(active) ? "" : active} preview={sample} posts={hasSection("posts") ? posts : []} discounts={discounts}
        reviewAccess={access.allowed ? "owner" : access.checking ? "checking" : access.failed ? "error" : "visitor"}/>
      {hasSection("about") && <section id="business-about" className={styles.section} hidden={active !== "about"}>
        <h2>Haqqımızda</h2>
        {description && <p className={styles.about}>{description}</p>}
        {teamInAbout(sector) && <TeamSection business={business}/>}
      </section>}
      {hasSection("portfolio") && active === "portfolio" && <section id="business-portfolio" className={styles.section}>
        <h2>{currentLabel} {portfolio.projects.length > 0 && !clientId && <span>{portfolio.projects.length} layihə</span>}</h2>
        {localPortfolio}
        <Projects portfolio={portfolio} clientId={clientId} onSelect={setClientId}
          onContact={showContact ? () => selectSection("contact") : undefined}/>
        {!clientId && <PortfolioClients portfolio={portfolio}/>}
        <ReferenceLetters rows={clientId ? letters.filter(letter => portfolio.projects.some(
          project => project.clientId === clientId && letter.projectId === project.id,
        )) : letters}/>
        {demoOwner && managing && !clientId && <div style={{ width: "fit-content", marginTop: 16 }}>
          <LetterPreviewButton businessTitle={business.title}/>
        </div>}
      </section>}
      {gallery.length > 0 && hasSection(showPortfolio ? "portfolio" : "gallery") && <section id="business-gallery" className={styles.section} hidden={active !== "gallery" && !(active === "portfolio" && !clientId)}>
        <h2>Qalereya <span>{gallery.length}</span></h2>
        <div className={styles.gallery} data-count={Math.min(gallery.length, 5)}>
          {gallery.map((image, index) => <button key={image} type="button" onClick={() => setPreview(image)} aria-label={`Şəkli böyüt, ${index + 1}`}>
            <img src={image} alt={`${business.title} qalereyası · ${index + 1} / ${gallery.length}`} loading="lazy" onError={() => imageFailed(image)}/>
          </button>)}
        </div>
      </section>}
      {demoOwner && managing && active === "statistics" && <section id="business-statistics" className={styles.section}>
        <h2>Profilin statistikası</h2>
        <ProfileAnalytics metrics={metrics} name={business.title} networks={socials.map(link => link.label)}
          hasMessage={business.status === "active" && business.id > 0}/>
      </section>}
      {showContact && <section id="business-contact" className={styles.section} hidden={active !== "contact"}>
        <h2>Əlaqə</h2>
        <div className={styles.contacts}>
          {mainPhoneAction()}
          {draft && business.id === 0 && business.email && <a className={styles.fact} href={"mailto:" + business.email} onClick={() => recordContact("email")}>
            <Mail size={18}/><span>E-poçt<strong>{business.email}</strong></span>
          </a>}
          {phones.map(item => phoneAction("tel:" + item.number, item.label))}
          {questions.map(channel => <a key={channel.label} className={styles.fact} href={channel.href}
            onClick={() => recordContact(channel.label === "WhatsApp" ? "whatsapp" : channel.label === "E-poçt" ? "email" : "telegram")}>
            {channel.label === "E-poçt" ? <Mail size={18}/> : <MessageCircle size={18}/>}
            <span>{channel.label}<strong>{channel.label === "WhatsApp" ? "WhatsApp-da aç" : channel.recipient}</strong></span>
          </a>)}
          {hiddenQuestions.map(channel => <button key={channel} type="button" className={styles.fact} disabled={phoneBusy}
            aria-label={(channel === "whatsapp" ? "WhatsApp" : "Telegram") + " · göstər"} onClick={() => void openHidden(channel)}>
            <MessageCircle size={18}/>
            <span>{channel === "whatsapp" ? "WhatsApp" : "Telegram"}<strong>{channel === "whatsapp" ? "WhatsApp-da aç" : "Telegram-da aç"}</strong></span>
          </button>)}
          {storefrontHref && <a className={styles.fact} href={storefrontHref} onClick={() => metrics.record("website")} target="_blank" rel="noopener noreferrer">
            <Globe size={18}/><span>Veb-sayt<strong>{siteName}<ArrowUpRight size={14}/></strong></span>
          </a>}
          <BusinessLocation business={business}/>
          {active === "contact" && <BusinessHours business={business}/>}
        </div>
        <SocialChannels links={socials} hidden={hiddenSocials} onReveal={revealSocial} onVisit={metrics.record}/>
        {active === "contact" && showCards && <div className={styles.cardEntry}>
          <div><h3>Biznesin vizit kartı</h3><p>PNG, PDF və telefon kontaktı</p></div>
          <ProfileCardButton trialId={trialPage?.id} displayOnly={!trialPage && draft && !!draftFeatures} business={cardBusiness} localProfile={localProfile} mode="public" demoOwner={demoOwner} onDownload={() => metrics.record("download")}/>
        </div>}
        {demoOwner && managing && active === "contact" && <div className={styles.localTools}>
          <div><h3>Biznes sahibi üçün</h3>
            <p>Yerli sınaq · yalnız bu brauzerdə</p>
          </div>
          <ProfileCardButton business={cardBusiness} editor demoOwner/>
          <CardRegistry/>
        </div>}
      </section>}
    </div>

    {!managing && (messageAction || ((phoneHref || hiddenPhone) && active !== "contact")) && <div className={styles.mobileContact} aria-label="Bizneslə əlaqə">
      {active !== "contact" && mainPhoneAction(true)}
      {messageAction}
    </div>}
    {notice && <button className={styles.notice} onClick={() => setNotice("")}>{notice} <X size={15}/></button>}
    {preview && previewImages.includes(preview) && <ImageViewer title={business.title} images={previewImages.map((src, index) => ({ src, overlay: src === cover ? coverBrand : undefined, alt: src === cover ? `${business.title} · üz qabığı` : `${business.title} · şəkil ${index + 1} / ${previewImages.length}` }))} initialIndex={previewImages.indexOf(preview)} onClose={() => setPreview(null)}/>}
  </div>;
}
