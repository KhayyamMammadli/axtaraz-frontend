"use client";

import { BusinessSearch } from "./business-search";
import { BusinessMessage } from "./business-message";
import { ProfileSections } from "./profile-sections";
import type { BlogPost } from "@/features/posts/api";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, Globe, Grid2X2, House,
  ChevronLeft, Expand, Phone, Plus, Share, X,
} from "lucide-react";
import type { AdType } from "@/features/listings/ad-types";
import { ImageViewer } from "@/components/image-viewer";
import { useFavorite } from "@/features/favorites/favorites-store";
import { isFeaturedBusiness } from "./featured-business";
import { BusinessLocation } from "./business-location";
import { BusinessHours } from "./business-hours";
import type { getOwnershipOffers, Ownership } from "./api";
import { ListingCard } from "@/features/listings/listing-card";
import styles from "./business-profile.module.css";

const typeLabels: Record<AdType, string> = { offer: "Təklif edilir", wanted: "Axtarılır", lost: "İtkin" };

const networks = {
  instagram: { label: "Instagram", base: "https://www.instagram.com/" },
  facebook: { label: "Facebook", base: "https://www.facebook.com/" },
  x: { label: "X", base: "https://x.com/" },
  telegram: { label: "Telegram", base: "https://t.me/" },
  youtube: { label: "YouTube", base: "https://www.youtube.com/@" },
};

function displayPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.replace(/^(994|0)(\d{2})(\d{3})(\d{2})(\d{2})$/, (_, prefix, code, first, second, third) =>
    `${prefix === "994" ? "+994 " : "0"}${code} ${first} ${second} ${third}`);
}

function socialHref(value: string, base: string) {
  const handle = value.trim().replace(/^@/, "");
  if (/^[a-zA-Z0-9._-]+$/.test(handle)) return base + encodeURIComponent(handle);
  return webHref(value);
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

export function BusinessProfile({ business, offers, query, page, categories, categoryId, adType, preview: sample, posts }: {
  preview: boolean;
  posts: BlogPost[];
  business: Ownership;
  offers: Awaited<ReturnType<typeof getOwnershipOffers>> | null;
  query: string;
  page: number;
  categories: { id: number; title: string }[];
  categoryId?: number;
  adType?: AdType;
}) {
  const router = useRouter();
  const { saved: following, busy: followPending, toggle: toggleFollowing } = useFavorite("ownerships", business.id, {
    title: business.title,
    image: business.main_image_full || business.main_image || business.cover_image_full || business.cover_image,
    href: `/ownerships/${business.id}`,
  });
  const [active, setActive] = useState("home");
  const menu = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const avatar = [business.main_image_full, business.main_image].find(src => src && !failedImages.includes(src));
  const enabled = (key: string) => business.active_menu_links?.includes(key) !== false;
  const gallery = enabled("gallery")
    ? [...new Set((business.images_full?.length ? business.images_full : business.images) || [])].filter(src => src && !failedImages.includes(src))
    : [];
  const cover = [business.cover_image_full, business.cover_image].find(src => src && !failedImages.includes(src));
  const artwork = cover || gallery[0];
  const backdrop = artwork || avatar;
  const previewImages = [...new Set([...(artwork ? [artwork] : []), ...gallery])];
  const count = offers?.count ?? business.products_count ?? 0;
  const phone = business.mobile_number?.trim() || "";
  const digits = phone.replace(/\D/g, "");
  const phoneHref = digits ? `tel:${phone.startsWith("+") || digits.startsWith("994") ? "+" : ""}${digits}` : "";
  const socials = Object.entries(networks).flatMap(([key, { label, base }]) => {
    const value = business.socials?.[key];
    const href = value ? socialHref(value, base) : undefined;
    return href ? [{ label, href, icon: key }] : [];
  });
  const storefrontHref = webHref(business.url);
  const siteName = storefrontHref && new URL(storefrontHref).hostname;
  const description = business.description?.replace(/<[^>]*>/g, "").trim();
  const showOffers = enabled("products") && Boolean(count || offers?.items.length || !offers || query || categoryId || adType);
  const contacts = offers?.contacts ?? [];
  const discounts = offers?.discounts ?? [];
  const canMessage = contacts.length > 0;
  const showAbout = enabled("about") && Boolean(description);
  const showContact = Boolean(phoneHref || business.address?.trim() || storefrontHref || socials.length);
  const sections = [
    { id: "home", label: "Ana səhifə" },
    { id: "offers", label: "Elanlar", count, visible: showOffers },
    { id: "discounts", label: "Kampaniyalar", visible: Boolean(discounts.length || sample) },
    { id: "posts", label: "Bloqlar", visible: Boolean(posts.length || sample) },
    { id: "branches", label: "Filiallar", visible: sample },
    { id: "ratings", label: "Rəylər", visible: sample },
    { id: "about", label: "Haqqımızda", visible: showAbout },
    { id: "gallery", label: "Qalereya", count: gallery.length, visible: gallery.length > 0 },
    { id: "stats", label: "Statistika", visible: Boolean(offers?.count) },
    { id: "contact", label: "Əlaqə", visible: showContact },
  ].filter(section => section.visible !== false);
  const sectionIds = sections.map(section => section.id).join(",");
  const offersHref = (number: number, category?: number, type: AdType | null = adType ?? null, term = query) => {
    const params = new URLSearchParams();
    if (sample) params.set("preview", "biznes");
    if (number > 1) params.set("page", String(number));
    if (term) params.set("q", term);
    if (type) params.set("ad_type", type);
    if (category) params.set("category_id", String(category));
    return `/ownerships/${business.id}${params.size ? `?${params}` : ""}#business-offers`;
  };

  // A section is a view of the same profile. Keep one browser entry for the visit.
  useEffect(() => {
    function syncSection() {
      const id = window.location.hash.replace(/^#business-/, "");
      const selected = sectionIds.split(",").includes(id) ? id : "home";
      setActive(selected);
      if (selected !== "home" && selected !== "offers") window.scrollTo({ top: 0 });
    }
    syncSection();
    window.addEventListener("hashchange", syncSection);
    return () => window.removeEventListener("hashchange", syncSection);
  }, [business.id, sectionIds, query, page, adType, categoryId]);

  function selectSection(id: string) {
    window.history.replaceState(null, "", `#business-${id}`);
    setActive(id);
    requestAnimationFrame(() => {
      if (id === "offers") document.getElementById("business-offers")?.scrollIntoView({ block: "start" });
      else window.scrollTo({ top: 0 });
    });
  }

  useEffect(() => {
    const link = menu.current?.querySelector<HTMLElement>("[aria-current]");
    const row = link?.parentElement;
    if (link && row && row.scrollWidth > row.clientWidth) {
      row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
    }
  }, [active]);

  function imageFailed(src: string) {
    setFailedImages(current => current.includes(src) ? current : [...current, src]);
  }

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function share() {
    const url = new URL(window.location.pathname, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: business.title, url });
      else { await navigator.clipboard.writeText(url); setNotice("Keçid kopyalandı."); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("Paylaşım tamamlanmadı.");
    }
  }

  return <div className={styles.screen} data-business-profile>
    <header id="business-home" className={styles.hero}>
      <div className={styles.cover}>
        {backdrop && <div className={styles.backdrop} data-cover={Boolean(cover)} aria-hidden="true">
          {!cover && <img className={styles.ambient} src={backdrop} alt="" onError={() => imageFailed(backdrop)}/>}
          {artwork && <img className={styles.artwork} src={artwork} alt="" onError={() => imageFailed(artwork)}/>}
        </div>}
        <div className={styles.topbar}>
          <button type="button" aria-label="Geri qayıt" title="Geri qayıt" onClick={() => { if (window.history.length > 1) router.back(); else router.replace("/ownerships"); }}>
            <ChevronLeft size={24} aria-hidden="true"/>
          </button>
          <div>
            {artwork && <button type="button" aria-label="Üz qabığını böyüt" title="Üz qabığını böyüt" onClick={() => setPreview(artwork)}>
              <Expand size={20} aria-hidden="true"/>
            </button>}
            <button type="button" onClick={share} aria-label="Biznesi paylaş" title="Biznesi paylaş"><Share size={20} aria-hidden="true"/></button>
          </div>
        </div>
      </div>
      <div className={styles.profile}>
        <div className={styles.identity}>
          <div className={styles.logo}>
            {avatar ? <img src={avatar} alt={`${business.title} loqosu`} onError={() => imageFailed(avatar)}/> : <span>{business.title[0]}</span>}
            {isFeaturedBusiness(business) && <img className={styles.featured} src="/img/featured-business-badge.svg" alt="Seçilmiş biznes"/>}
          </div>
          <div className={styles.intro}>
            {business.category?.title && <p className={styles.eyebrow}>{business.category.title}</p>}
            <h1>{business.title}</h1>
            {business.slogan?.trim() && <p className={styles.slogan}>{business.slogan}</p>}
          </div>
          <div className={styles.actions}>
            <BusinessMessage contacts={contacts} name={business.title}/>
            <button className={styles.follow} type="button" disabled={followPending} onClick={event => void toggleFollowing(event)} aria-pressed={following}>
              {following ? <Check size={16}/> : <Plus size={16}/>}{following ? "İzlənir" : "İzlə"}
            </button>
          </div>
        </div>
        {active !== "contact" && <div className={styles.info}>
          <BusinessLocation business={business}/>
          <BusinessHours workDays={business.work_days} names={business.work_day_names}/>
          {phoneHref && <a className={styles.fact} href={phoneHref}>
            <Phone size={18}/><span>Telefon<strong>{displayPhone(phone)}</strong></span>
          </a>}
          {storefrontHref && <a className={styles.fact} href={storefrontHref} target="_blank" rel="noopener noreferrer">
            <Globe size={18}/><span>Veb-sayt<strong>{siteName}<ArrowUpRight size={14}/></strong></span>
          </a>}
        </div>}
      </div>
    </header>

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

    <div className={styles.content}>
      {sample && <p className={styles.previewNotice}>Yerli önizləmə · Nümunə kimi işarələnən məlumatlar biznesə aid deyil.</p>}
      {showOffers && <section id="business-offers" className={styles.section} hidden={active !== "home" && active !== "offers"}>
        <div className={styles.offersHead}>
          <h2 aria-live="polite">Elanlar <span>{offers?.total ?? count}</span></h2>
          <BusinessSearch key={`${categoryId}-${adType}`} query={query}
            href={term => offersHref(1, categoryId, adType, term)} onSearch={() => setActive("offers")} />
        </div>
        {((offers?.types.length ?? 0) > 1 || adType) && <nav className={styles.types} aria-label="Elan növü">
          <Link replace href={offersHref(1, categoryId, null)} aria-current={!adType ? "page" : undefined}>Hamısı</Link>
          {offers?.types.map(type => <Link key={type} replace href={offersHref(1, categoryId, type)}
            aria-current={adType === type ? "page" : undefined}>{typeLabels[type]}</Link>)}
        </nav>}
        {(categories.length > 1 || categoryId) && <nav className={styles.categories} aria-label="Elan kateqoriyaları">
          <Link replace href={offersHref(1)} aria-current={!categoryId ? "page" : undefined}>
            <Grid2X2 size={15} aria-hidden="true"/> {(offers?.types.length ?? 0) > 1 || adType ? "Bütün kateqoriyalar" : "Hamısı"}
          </Link>
          {categories.map(category => (
            <Link key={category.id} replace href={offersHref(1, category.id)} prefetch={false} aria-current={categoryId === category.id ? "page" : undefined}>
              {category.title}
            </Link>
          ))}
        </nav>}
        {offers && offers.items.length > 0 && <div className={`listing-grid ${styles.offers}`}>{offers.items.map(item => <ListingCard key={item.id} listing={item}/>)}</div>}
        {!offers?.items.length && <p className={styles.empty} role="status">
          {offers ? "Uyğun elan tapılmadı." : "Elanlar yüklənmədi."}
          {(query || adType || categoryId) && <Link replace href={offersHref(1, undefined, null, "")}>Filtrləri sıfırla</Link>}
        </p>}
        {offers && (offers.lastPage > 1 || page > 1) && <nav className={styles.pagination} aria-label="Elan səhifələri">
          {page > 1 && <Link replace href={offersHref(page - 1, categoryId)}><ArrowLeft size={16}/>Əvvəlki</Link>}
          <span>{page} / {Math.max(offers.lastPage, page)}</span>
          {page < offers.lastPage && <Link replace href={offersHref(page + 1, categoryId)}>Növbəti<ArrowRight size={16}/></Link>}
        </nav>}
      </section>}
      <ProfileSections active={active} preview={sample} posts={posts} discounts={discounts}
        views={offers?.views} count={offers?.count ?? 0} />
      {showAbout && <section id="business-about" className={styles.section} hidden={active !== "home" && active !== "about"}>
        <h2>Haqqımızda</h2>
        <p className={styles.about}>{description}</p>
      </section>}
      {gallery.length > 0 && <section id="business-gallery" className={styles.section} hidden={active !== "home" && active !== "gallery"}>
        <h2>Qalereya <span>{gallery.length}</span></h2>
        <div className={styles.gallery} data-count={Math.min(gallery.length, 5)}>
          {gallery.map((image, index) => <button key={image} type="button" onClick={() => setPreview(image)} aria-label={`Şəkli böyüt, ${index + 1}`}>
            <img src={image} alt={`${business.title} qalereyası`} loading="lazy" onError={() => imageFailed(image)}/>
          </button>)}
        </div>
      </section>}
      {showContact && <section id="business-contact" className={styles.section} hidden={active !== "home" && active !== "contact"}>
        <h2>Əlaqə</h2>
        <div className={styles.contacts}>
          {phoneHref && <a className={styles.fact} href={phoneHref}><Phone size={18}/><span>Telefon<strong>{displayPhone(phone)}</strong></span></a>}
          {storefrontHref && <a className={styles.fact} href={storefrontHref} target="_blank" rel="noopener noreferrer"><Globe size={18}/><span>Veb-sayt<strong>{siteName}<ArrowUpRight size={14}/></strong></span></a>}
          {socials.map(({ href, label, icon }) => <a key={icon} href={href} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={15}/></a>)}
          <BusinessLocation business={business}/>
          {active === "contact" && <BusinessHours workDays={business.work_days} names={business.work_day_names}/>}
        </div>
      </section>}
    </div>

    {(canMessage || phoneHref) && <div className={styles.mobileContact} aria-label="Bizneslə əlaqə">
      {phoneHref && <a href={phoneHref}><Phone size={19}/>Zəng et</a>}
      <BusinessMessage contacts={contacts} name={business.title}/>
    </div>}
    {notice && <button className={styles.notice} onClick={() => setNotice("")}>{notice} <X size={15}/></button>}
    {preview && previewImages.includes(preview) && <ImageViewer title={business.title} images={previewImages.map(src => ({ src, alt: business.title }))} initialIndex={previewImages.indexOf(preview)} onClose={() => setPreview(null)}/>}
  </div>;
}
