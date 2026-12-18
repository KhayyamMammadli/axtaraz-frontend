"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, BadgeCheck, Check, Contact, Crown, Folder, Globe, Grid2X2, Images,
  Maximize2, MessageCircle, Phone, Plus, Search, Share2, X,
} from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { useFavorite } from "@/features/favorites/favorites-store";
import { BusinessLocation } from "./business-location";
import { BusinessHours } from "./business-hours";
import type { getOwnershipOffers, Ownership } from "./api";
import { ListingCard } from "@/features/listings/listing-card";
import styles from "./business-profile.module.css";

const sections = [
  { id: "about", key: "about", label: "Haqqımızda", icon: Contact },
  { id: "gallery", key: "gallery", label: "Qalereya", icon: Images },
  { id: "offers", key: "products", label: "Təkliflər", icon: Folder },
];
const networks = {
  instagram: { label: "Instagram", base: "https://www.instagram.com/" },
  facebook: { label: "Facebook", base: "https://www.facebook.com/" },
  x: { label: "X", base: "https://x.com/" },
  telegram: { label: "Telegram", base: "https://t.me/" },
  youtube: { label: "YouTube", base: "https://www.youtube.com/@" },
};
const levels: Record<string, string> = { vip: "VIP", premium: "Premium" };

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

export function BusinessProfile({ business, offers, query, page, categories, categoryId }: {
  business: Ownership;
  offers: Awaited<ReturnType<typeof getOwnershipOffers>> | null;
  query: string;
  page: number;
  categories: { id: number; title: string }[];
  categoryId?: number;
}) {
  const router = useRouter();
  const { saved: following, busy: followPending, toggle: toggleFollowing } = useFavorite("ownerships", business.id, {
    title: business.title,
    image: business.main_image_full || business.main_image || business.cover_image_full || business.cover_image,
    href: `/ownerships/${business.id}`,
  });
  const visibleSections = sections.filter(section =>
    business.active_menu_links?.includes(section.key) !== false);
  const [active, setActive] = useState(visibleSections[0]?.id);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [failedCovers, setFailedCovers] = useState<string[]>([]);
  const avatar = business.main_image_full || business.main_image;
  const gallery = [...new Set((business.images_full?.length ? business.images_full : business.images) || [])].filter(Boolean);
  // The banner, or the first gallery photo when there is none, is shown as it is.
  const ownCover = [business.cover_image_full, business.cover_image, gallery[0]]
    .find((image): image is string => Boolean(image && !failedCovers.includes(image)));
  // With neither, the hero takes its colours from the logo, blurred.
  const backdrop = ownCover ?? (avatar && !failedCovers.includes(avatar) ? avatar : undefined);
  const previewImages = [...new Set([...(ownCover ? [ownCover] : []), ...gallery])];
  const isActive = business.status === "active";
  const statusLabel = isActive ? "Aktiv" : business.status === "pending" ? "Gözləmədə" : "Deaktiv";
  const count = business.products_count ?? offers?.total ?? 0;
  const level = levels[business.level];
  const joined = business.created_at ? new Date(business.created_at).getUTCFullYear() : NaN;
  const phone = business.mobile_number?.trim();
  const digits = phone?.replace(/\D/g, "") ?? "";
  const phoneHref = digits ? `tel:${phone?.startsWith("+") || digits.startsWith("994") ? "+" : ""}${digits}` : "";
  const socials = Object.entries(networks).flatMap(([key, { label, base }]) => {
    const value = business.socials?.[key];
    const href = value ? socialHref(value, base) : undefined;
    return href ? [{ label, href, icon: key }] : [];
  });
  const storefrontHref = webHref(business.url);
  // Opens the customer's discussion with this business (or a new one, started by the first message)
  const messageHref = `/messages?business_id=${business.id}`;
  const hasSection = (id: string) => visibleSections.some(section => section.id === id);
  const sectionCount: Record<string, number | undefined> = { gallery: gallery.length, offers: count };
  const sectionIds = visibleSections.map(section => section.id).join(",");
  const description = business.description?.replace(/<[^>]*>/g, "").trim();
  const offersHref = (number: number, category?: number) => {
    const params = new URLSearchParams();
    if (number > 1) params.set("page", String(number));
    if (query) params.set("q", query);
    if (category) params.set("category_id", String(category));
    return `/ownerships/${business.id}${params.size ? `?${params}` : ""}#business-offers`;
  };

  // The section crossing the upper part of the screen is the one marked in the sticky bar.
  useEffect(() => {
    const targets = sectionIds.split(",").flatMap(id => document.getElementById(`business-${id}`) ?? []);
    if (!targets.length) return;
    const observer = new IntersectionObserver(entries => {
      const entry = entries.find(item => item.isIntersecting);
      if (entry) setActive(entry.target.id.replace("business-", ""));
    }, { rootMargin: "-25% 0px -65% 0px" });
    targets.forEach(target => observer.observe(target));
    return () => observer.disconnect();
  }, [sectionIds]);

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: business.title, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setNotice("Keçid kopyalandı."); }
    } catch { setNotice("Paylaşım tamamlanmadı."); }
  }

  return <div className={styles.screen} data-business-profile>
    <header className={styles.hero}>
      {backdrop && <div className={styles.backdrop} data-ambient={!ownCover} aria-hidden="true">
        <img key={backdrop} src={backdrop} alt="" onError={() => setFailedCovers(current => [...current, backdrop])}/>
      </div>}
      <div className={styles.heroInner}>
        <div className={styles.topbar}>
          <button type="button" aria-label="Geri qayıt" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/ownerships"); }}>
            <ArrowLeft size={18}/><span>Geri</span>
          </button>
          <div>
            {ownCover && <button type="button" aria-label="Banner şəklini böyüt" onClick={() => setPreview(ownCover)}>
              <Maximize2 size={17}/><span>Banner</span>
            </button>}
            <button type="button" onClick={share} aria-label="Biznesi paylaş"><Share2 size={17}/><span>Paylaş</span></button>
          </div>
        </div>
        <div className={styles.heroBody}>
          <div className={styles.logo}>
            {avatar ? <img src={avatar} alt={`${business.title} loqosu`}/> : <span>{business.title[0]}</span>}
            <BadgeCheck className={styles.verified} size={32}/>
          </div>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>
              {level && <span className={styles.level}><Crown size={13}/>{level}</span>}
              {business.category?.title || "Biznes profili"}
            </p>
            <h1>{business.title}</h1>
            {business.slogan && <p className={styles.slogan}>{business.slogan}</p>}
            <ul className={styles.facts}>
              <li><strong>{count}</strong> elan</li>
              {hasSection("gallery") && <li><strong>{gallery.length}</strong> şəkil</li>}
              {Number.isFinite(joined) && <li>Qoşulub: <strong>{joined}</strong></li>}
              <li className={styles.status} data-active={isActive}>{statusLabel}</li>
            </ul>
          </div>
          <div className={styles.actions}>
            <button className={styles.follow} type="button" disabled={followPending} onClick={event => void toggleFollowing(event)} aria-pressed={following}>
              {following ? <Check size={18}/> : <Plus size={18}/>}{following ? "İzlənir" : "İzlə"}
            </button>
            {phoneHref && <a className={styles.call} href={phoneHref}><Phone size={17}/>Zəng et</a>}
            <Link className={styles.message} href={messageHref}><MessageCircle size={17}/>Mesaj yaz</Link>
          </div>
        </div>
      </div>
    </header>

    {visibleSections.length > 0 && <nav className={styles.tabs} aria-label="Biznes bölmələri">
      <div>
        {visibleSections.map(({ id, label, icon: Icon }) => <a key={id} href={`#business-${id}`} aria-current={active === id ? "true" : undefined} onClick={() => setActive(id)}>
          <Icon size={17}/>{label}{sectionCount[id] !== undefined && <span>{sectionCount[id]}</span>}
        </a>)}
      </div>
    </nav>}

    <div className={styles.layout}>
      <aside className={styles.card} aria-label="Əlaqə məlumatları">
        <BusinessHours workDays={business.work_days} names={business.work_day_names}/>
        <BusinessLocation business={business}/>
        <div className={styles.block}>
          <h2>Telefon</h2>
          {phoneHref ? <a className={styles.phone} href={phoneHref}><Phone size={18}/>{phone}</a> : <p className={styles.blank}>Nömrə qeyd edilməyib</p>}
        </div>
        {(business.subdomain || storefrontHref) && <div className={styles.block}>
          <h2>İnternetdə</h2>
          <dl className={styles.web}>
            {storefrontHref && <div><dt><Globe size={16}/><span className="sr-only">Veb-sayt</span></dt><dd><a href={storefrontHref} target="_blank" rel="noopener noreferrer">{business.url?.replace(/^https?:\/\//, "")}</a></dd></div>}
            {business.subdomain && <div><dt>Subdomen</dt><dd>{business.subdomain}</dd></div>}
          </dl>
        </div>}
        {socials.length > 0 && <div className={styles.block}>
          <h2>Sosial media</h2>
          <div className={styles.socials} role="group" aria-label="Sosial media">
            {socials.map(({ href, label, icon }) => <a key={icon} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
              <img src={`https://cdn.simpleicons.org/${icon}`} alt="" width={19} height={19}/>
            </a>)}
          </div>
        </div>}
      </aside>

      <div className={styles.content}>
        {hasSection("about") && <section id="business-about" className={styles.section}>
          <h2>Haqqımızda</h2>
          <div className={styles.about}>
            <p className={styles.lede}>{business.slogan || business.title}</p>
            {description && <p>{description}</p>}
          </div>
        </section>}

        {hasSection("gallery") && <section id="business-gallery" className={styles.section}>
          <h2>Qalereya <span>{gallery.length}</span></h2>
          {gallery.length > 0
            ? <div className={styles.gallery} data-count={Math.min(gallery.length, 5)}>
              {gallery.map(image => <button key={image} type="button" onClick={() => setPreview(image)} aria-label="Şəkli böyüt"><img src={image} alt={`${business.title} qalereyası`} loading="lazy"/></button>)}
            </div>
            : <p className={styles.empty}>Qalereyada şəkil yoxdur.</p>}
        </section>}

        {hasSection("offers") && <section id="business-offers" className={styles.section}>
          <div className={styles.offersHead}>
            <h2>Təkliflər <span>{count}</span></h2>
            <form action={`/ownerships/${business.id}#business-offers`} className={styles.search} role="search" aria-label="Biznes təklifləri">
              <Search size={17} aria-hidden="true"/>
              <input key={query} name="q" maxLength={200} aria-label="Təkliflərdə axtar" placeholder="Təkliflərdə axtar..." defaultValue={query}/>
              {categoryId && <input type="hidden" name="category_id" value={categoryId}/>}
              <button type="submit">Axtar</button>
            </form>
          </div>
          <nav className={styles.categories} aria-label="Təklif kateqoriyaları">
            <Link href={offersHref(1)} aria-current={!categoryId ? "page" : undefined}>
              <Grid2X2 size={15} aria-hidden="true"/> Hamısı
            </Link>
            {categories.map(category => (
              <Link key={category.id} href={offersHref(1, category.id)} prefetch={false} aria-current={categoryId === category.id ? "page" : undefined}>
                {category.title}
              </Link>
            ))}
          </nav>
          {offers && offers.items.length > 0 && <div className={`listing-grid ${styles.offers}`}>{offers.items.map(item => <ListingCard key={item.id} listing={item}/>)}</div>}
          {!offers?.items.length && <p className={styles.empty}>{offers ? "Təklif tapılmadı." : "Təkliflər yüklənmədi."}</p>}
          {offers && (offers.lastPage > 1 || page > 1) && <nav className={styles.pagination} aria-label="Təklif səhifələri">
            {page > 1 && <Link href={offersHref(page - 1, categoryId)}><ArrowLeft size={16}/>Əvvəlki</Link>}
            <span>{page} / {Math.max(offers.lastPage, page)}</span>
            {page < offers.lastPage && <Link href={offersHref(page + 1, categoryId)}>Növbəti<ArrowRight size={16}/></Link>}
          </nav>}
        </section>}
      </div>
    </div>

    <div className={styles.mobileContact} aria-label="Bizneslə əlaqə">
      {phoneHref ? <a href={phoneHref}><Phone size={19}/>Zəng et</a> : <span>Nömrə qeyd edilməyib</span>}
      <Link href={messageHref}><MessageCircle size={19}/>Mesaj yaz</Link>
    </div>
    {notice && <button className={styles.notice} onClick={() => setNotice("")}>{notice} <X size={15}/></button>}
    {preview && previewImages.includes(preview) && <ImageViewer title={business.title} images={previewImages.map(src => ({ src, alt: business.title }))} initialIndex={previewImages.indexOf(preview)} onClose={() => setPreview(null)}/>}
  </div>;
}
