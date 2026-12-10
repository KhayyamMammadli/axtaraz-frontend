"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Share2, BadgeCheck, ChevronDown, MessageCircle, Contact, Folder, Grid2X2, Images, Search, Phone, X } from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { useFavorite } from "@/features/favorites/favorites-store";
import { BusinessLocation } from "./business-location";
import { BusinessHours } from "./business-hours";
import type { getOwnershipOffers, Ownership } from "./api";
import { ListingCard } from "@/features/listings/listing-card";
import styles from "./business-profile.module.css";

const sections = [
  { id: "about", key: "about", label: "Haqqımızda", icon: Contact },
  { id: "offers", key: "products", label: "Təkliflər", icon: Folder },
  { id: "gallery", key: "gallery", label: "Qalereya", icon: Images },
];
const networks = {
  instagram: { label: "Instagram", base: "https://www.instagram.com/" },
  facebook: { label: "Facebook", base: "https://www.facebook.com/" },
  x: { label: "X", base: "https://x.com/" },
  telegram: { label: "Telegram", base: "https://t.me/" },
  youtube: { label: "YouTube", base: "https://www.youtube.com/@" },
};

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
  const cover = [business.cover_image_full, business.cover_image, gallery[0], avatar]
    .find((image): image is string => Boolean(image && !failedCovers.includes(image)));
  const previewImages = [...new Set([...(cover ? [cover] : []), ...gallery])];
  const isActive = business.status === "active";
  const statusLabel = isActive ? "Aktiv" : business.status === "pending" ? "Gözləmədə" : "Deaktiv";
  const count = business.products_count ?? offers?.total ?? 0;
  const phone = business.mobile_number?.trim();
  const digits = phone?.replace(/\D/g, "") ?? "";
  const phoneHref = digits ? `tel:${phone?.startsWith("+") || digits.startsWith("994") ? "+" : ""}${digits}` : "";
  const socials = Object.entries(networks).flatMap(([key, { label, base }]) => {
    const value = business.socials?.[key];
    const href = value ? socialHref(value, base) : undefined;
    return href ? [{ label, href, icon: key }] : [];
  });
  const storefrontHref = webHref(business.url);
  const hasSection = (id: string) => visibleSections.some(section => section.id === id);
  const offersHref = (number: number, category?: number) => {
    const params = new URLSearchParams();
    if (number > 1) params.set("page", String(number));
    if (query) params.set("q", query);
    if (category) params.set("category_id", String(category));
    return `/ownerships/${business.id}${params.size ? `?${params}` : ""}#business-offers`;
  };
  async function share() {
    try { if (navigator.share) await navigator.share({ title: business.title, url: window.location.href }); else { await navigator.clipboard.writeText(window.location.href); setNotice("Keçid kopyalandı."); } } catch { setNotice("Paylaşım tamamlanmadı."); }
  }
  return <div className={styles.screen} data-business-profile><article className={styles.profile}>
    <div className={styles.cover}>
      {cover && <button type="button" className={styles.coverPreview} aria-label="Banner şəklini böyüt" onClick={() => setPreview(cover)}>
        <img key={cover} src={cover} alt={`${business.title} banneri`} onError={() => setFailedCovers(current => [...current, cover])}/>
      </button>}
      <div className={styles.coverActions}><button type="button" aria-label="Geri qayıt" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/ownerships"); }}><ArrowLeft size={20}/><span>Geri</span></button><button type="button" onClick={share} aria-label="Biznesi paylaş"><Share2 size={20}/><span>Paylaş</span></button></div>
    </div>
    <div className={styles.identity}><div className={styles.avatar}>{avatar ? <img src={avatar} alt={business.title}/> : <span>{business.title[0]}</span>}<BadgeCheck className={styles.verified} size={34}/></div><div className={styles.identityText}><h1>{business.title}</h1><p>{count} elan <span>·</span> {business.category?.title || "Biznes profili"} <span>·</span> <span className={styles.businessStatus} data-active={isActive}>{statusLabel}</span></p></div><button className={styles.follow} type="button" disabled={followPending} onClick={event => void toggleFollowing(event)} aria-pressed={following}>{following ? "İzlənir" : "İzlə"}</button></div>
    <div className={styles.infoBar}>
      <BusinessLocation business={business}/>
      <BusinessHours days={business.work_day_names}/>
      {phoneHref ? <a href={phoneHref}><Phone size={18}/>{phone}</a> : <div><Phone size={18}/>Nömrə qeyd edilməyib</div>}
      <Link href="/messages"><MessageCircle size={20}/> Mesaj yaz <ChevronDown size={15}/></Link>
    </div>
    {(business.subdomain || storefrontHref || socials.length > 0) && <div className={styles.webPresence}>
      {(business.subdomain || storefrontHref) && <dl className={styles.webDetails}>
        {business.subdomain && <div><dt>Subdomen</dt><dd>{business.subdomain}</dd></div>}
        {storefrontHref && <div><dt>Veb-sayt</dt><dd><a href={storefrontHref} target="_blank" rel="noopener noreferrer">{business.url}</a></dd></div>}
      </dl>}
      {socials.length > 0 && <div className={styles.socialLinks} role="group" aria-label="Sosial media">
        {socials.map(({ href, label, icon }) => <a key={icon} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
          <img src={`https://cdn.simpleicons.org/${icon}`} alt="" width={19} height={19}/>
        </a>)}
      </div>}
    </div>}
    {visibleSections.length > 0 && <nav className={styles.tabs} aria-label="Biznes bölmələri">
      {visibleSections.map(({ id, label, icon: Icon }) => <a key={id} href={`#business-${id}`} className={active === id ? styles.active : ""} onClick={() => setActive(id)}><Icon size={20}/>{label}</a>)}
    </nav>}
    {hasSection("about") && <section id="business-about" className={styles.about}>
      <h2>{business.slogan || business.title}</h2>
      {business.description && <p>{business.description.replace(/<[^>]*>/g, "")}</p>}
    </section>}
    {hasSection("gallery") && <section id="business-gallery" className={styles.section}>
      <h2>Qalereya</h2>
      {gallery.length > 0 ? <div className={styles.gallery}>{gallery.map(image => <button key={image} onClick={() => setPreview(image)} aria-label="Şəkli böyüt"><img src={image} alt={`${business.title} qalereyası`}/></button>)}</div> : <p className={styles.empty}>Qalereyada şəkil yoxdur.</p>}
    </section>}
    {hasSection("offers") && <section id="business-offers" className={styles.section}>
      <h2>Təkliflər</h2>
      <form action={`/ownerships/${business.id}#business-offers`} className={styles.search} role="search" aria-label="Biznes təklifləri">
        <input key={query} name="q" maxLength={200} aria-label="Təkliflərdə axtar" placeholder="Təkliflərdə axtar..." defaultValue={query}/>
        {categoryId && <input type="hidden" name="category_id" value={categoryId}/>}
        <button type="submit" aria-label="Axtar"><Search size={19}/></button>
      </form>
      <nav className={styles.categories} aria-label="Təklif kateqoriyaları">
        <Link href={offersHref(1)} aria-current={!categoryId ? "page" : undefined}>
          <Grid2X2 size={18} aria-hidden="true"/> Bütün təkliflər <span>({count})</span>
        </Link>
        {categories.map(category => (
          <Link key={category.id} href={offersHref(1, category.id)} prefetch={false} aria-current={categoryId === category.id ? "page" : undefined}>
            <Folder size={18} fill="currentColor" aria-hidden="true"/> {category.title}
          </Link>
        ))}
      </nav>
      {offers && offers.items.length > 0 && <div className={`listing-grid ${styles.offers}`}>{offers.items.map(item => <ListingCard key={item.id} listing={item}/>)}</div>}
      {!offers?.items.length && <p className={styles.empty}>{offers ? "Təklif tapılmadı." : "Təkliflər yüklənmədi."}</p>}
      {offers && (offers.lastPage > 1 || page > 1) && <nav className={styles.pagination} aria-label="Təklif səhifələri">
        {page > 1 && <Link href={offersHref(page - 1, categoryId)}>Əvvəlki</Link>}
        {page < offers.lastPage && <Link href={offersHref(page + 1, categoryId)}>Növbəti</Link>}
      </nav>}
    </section>}
  </article><div className={styles.mobileContact} aria-label="Bizneslə əlaqə">{phoneHref ? <a href={phoneHref}><Phone size={19}/>Zəng et</a> : <span>Nömrə qeyd edilməyib</span>}<Link href="/messages"><MessageCircle size={19}/>Mesaj yaz</Link></div>{notice && <button className={styles.notice} onClick={() => setNotice("")}>{notice} <X size={15}/></button>}{preview && previewImages.includes(preview) && <ImageViewer title={business.title} images={previewImages.map(src => ({ src, alt: business.title }))} initialIndex={previewImages.indexOf(preview)} onClose={() => setPreview(null)}/>}</div>;
}
