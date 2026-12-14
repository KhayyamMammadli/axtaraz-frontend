"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, BadgeCheck, ChevronDown, ChevronRight, Clock, Eye, Heart, MapPin, Maximize2, MessageCircle, MoreHorizontal, Phone, Megaphone, ShieldCheck, UserRound, X } from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { LocationDialog } from "@/features/ownerships/business-location";
import { ProductContact } from "./product-contact";
import { ListingCard } from "./listing-card";
import { PlateViewer } from "./plate-viewer";
import { MobileNumberPreview } from "./mobile-number-preview";
import type { PlateNumber } from "./registration-plates";
import type { Listing } from "./data";
import styles from "./product-detail.module.css";
import videoStyles from "./product-video.module.css";
import { ImageIcon, PlayCircle } from "lucide-react";
import { useFavorite } from "@/features/favorites/favorites-store";
import { PromoteListingDialog } from "@/features/payments/service-dialogs";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { useSession } from "@/features/auth/session";
import { BannerSlot } from "@/features/banners/banner-slot";

function SiteIcon({ code }: { code: string }) { return <span className={styles.siteIcon} aria-hidden="true">{String.fromCodePoint(parseInt(code, 16))}</span>; }
/** Default reason per status when the moderator wrote none */
const INACTIVE_TEXT: Record<string, string> = {
  PENDING: "Elanınız moderator tərəfindən yoxlanılır və təsdiqləndikdən sonra yayımlanacaq.",
  REWORK: "Etdiyiniz dəyişikliklər yoxlanılır, təsdiqləndikdən sonra elan yenidən yayımlanacaq.",
  REEDIT: "Elan təsdiqlənmədi. Zəhmət olmasa elanı düzəliş edib yenidən göndərin.",
  CANCELLED: "Elan qaydalara uyğun gəlmədiyi üçün ləğv edilib.",
  FINISHED: "Elanın müddəti bitib.",
};

function PlateDetailMedia({ plate, videoStage, videoButton }: { plate: PlateNumber; videoStage: ReactNode; videoButton: ReactNode }) {
  return <div className={styles.plateMedia}>
    {videoStage}
    <PlateViewer plate={plate} hidden={Boolean(videoStage)} />
    {videoButton}
  </div>;
}

function ProductDescription({ description }: { description?: string }) {
  const id = useId();
  const text = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const paragraph = text.current;
    if (!paragraph) return;
    let active = true;
    function measure() {
      if (!active || !paragraph) return;
      const style = getComputedStyle(paragraph);
      const previewHeight = parseFloat(style.lineHeight) * Number(style.getPropertyValue("--description-lines"));
      // Some browsers count only visible lines in scrollHeight while a clamp is active.
      const clamp = paragraph.style.webkitLineClamp;
      paragraph.style.webkitLineClamp = "unset";
      const naturalHeight = paragraph.scrollHeight;
      paragraph.style.webkitLineClamp = clamp;
      setHasMore(naturalHeight > previewHeight + 1);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(paragraph);
    void document.fonts.ready.then(measure);
    measure();
    return () => { active = false; observer.disconnect(); };
  }, [description, expanded]);

  return <section className={styles.description}>
    <h2>Elanın təsviri</h2>
    <p id={id} ref={text} className={expanded ? undefined : styles.clamped}>
      {description?.trim() || "Təsvir əlavə edilməyib."}
    </p>
    {hasMore && <button type="button" aria-expanded={expanded} aria-controls={id}
      onClick={() => setExpanded(value => !value)}>
      {expanded ? "Daha az göstər" : "Daha çox göstər"}<ChevronDown size={16} aria-hidden="true"/>
    </button>}
  </section>;
}

export function ProductDetail({ listing, related, resumePromotion = false }: { listing: Listing; related: Listing[]; resumePromotion?: boolean }) {
  const router = useRouter();
  const session = useSession();
  const { saved, busy: favoriteBusy, toggle: toggleSaved } = useFavorite("products", Number(listing.id), { title: listing.title, image: listing.image || listing.images?.[0], href: `/ad/${listing.slug}` });
  const [menu, setMenu] = useState(false), [promote, setPromote] = useState(false), [viewer, setViewer] = useState(false), [map, setMap] = useState(false);
  const [modal, setModal] = useState<string | null>(null), [notice, setNotice] = useState("");
  const openedPromotion = useRef<string | null>(null);

  function openPromotion() {
    if (listing.inactive) return;
    if (session.customer) setPromote(true);
    else openLoginModal({ next: `/ad/${encodeURIComponent(listing.slug)}?promote=1` });
  }

  useEffect(() => {
    if (!resumePromotion || !session.customer || listing.inactive || openedPromotion.current === listing.id) return;
    openedPromotion.current = listing.id;
    const current = new URL(window.location.href);
    current.searchParams.delete("promote");
    window.history.replaceState(window.history.state, "", current);
    setPromote(true);
  }, [resumePromotion, session.customer, listing.id, listing.inactive]);
  const [activeImage, setActiveImage] = useState(0);
  /** The full (silent) video of the ad plays in place of the big photo after "Videoya bax" */
  const [showVideo, setShowVideo] = useState(false);
  const images = listing.images?.length ? listing.images : listing.image ? [listing.image] : [];
  const plate = listing.registrationPlate;
  const mobileNumber = listing.mobileNumber;
  const videoStage = showVideo && listing.video?.url && <div className={videoStyles.stage}><video src={listing.video.url} poster={listing.video.posterUrl} controls autoPlay muted playsInline preload="auto" aria-label={`${listing.title} — video`}/></div>;
  const videoButton = listing.video?.url && <button type="button" className={`${videoStyles.watch} ${showVideo ? videoStyles.watchActive : ""}`} onClick={() => setShowVideo(value => !value)} aria-pressed={showVideo}>
    {showVideo ? <><ImageIcon size={18}/>{plate || mobileNumber ? "Nömrəyə qayıt" : "Şəkillərə qayıt"}</> : <><PlayCircle size={19}/>Videoya bax</>}
  </button>;
  const phone = listing.phone || "";
  const digits = phone.replace(/\D/g, "");
  const phoneHref = digits ? `tel:+${digits.startsWith("994") ? digits : digits.startsWith("0") ? `994${digits.slice(1)}` : digits}` : "";
  const messageHref = `/messages?${new URLSearchParams({ product_id: listing.id, product_slug: listing.slug })}`;
  const sellerHref = listing.seller?.href || "/full-search";
  const menuRoot = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (modal) dialog.current?.showModal(); }, [modal]);
  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => { if (!menuRoot.current?.contains(event.target as Node)) { setMenu(false); } };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenu(false); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [menu]);
  async function share() { setMenu(false); try { if (navigator.share) await navigator.share({ title: listing.title, url: window.location.href }); else { await navigator.clipboard.writeText(window.location.href); setNotice("Keçid kopyalandı."); } } catch { /* Cancelled by user. */ } }
  const location = { title: listing.title, latitude: listing.latitude, longitude: listing.longitude };
  const hasCoordinates = listing.latitude !== undefined && listing.longitude !== undefined;
  const address = listing.address?.trim() || [listing.location, listing.subway].filter(Boolean).join(" · ") || (hasCoordinates ? "Elanın xəritə nöqtəsi" : "Ünvan qeyd edilməyib");
  return <div className={styles.screen} data-product-detail><div className={`page-shell-wide ${styles.page}`}>
    <div className={styles.mobileBackRow}><button type="button" className={styles.mobileBack} aria-label="Geri qayıt" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/full-search"); }}><ArrowLeft size={25}/></button></div>
    {listing.inactive && <div className={styles.inactiveNotice} role="alert"><AlertTriangle size={22}/><div><strong>Bu elan aktiv deyil{listing.inactive.label ? ` — ${listing.inactive.label}` : ""}</strong><p>{listing.inactive.reason || INACTIVE_TEXT[listing.inactive.status] || "Elan hazırda saytda göstərilmir."}</p><span>Elanı yalnız siz görürsünüz.</span></div></div>}
    <nav className={styles.breadcrumb} aria-label="Səhifə yolu"><Link href="/">Ana səhifə</Link><ChevronRight size={14}/>{listing.breadcrumb?.length ? listing.breadcrumb.map((item,index)=><span key={item.id}><Link href={`/full-search?category=${item.id}`}>{item.title}</Link>{index < listing.breadcrumb!.length - 1 && " › "}</span>) : <Link href="/full-search">{listing.category || "Elanlar"}</Link>}</nav>
    <div className={styles.titleRow}><div className={styles.titleCopy}>{listing.price && <p className={styles.mobilePrice}>{listing.price}</p>}<h1>{listing.title}</h1></div><div className={styles.topActions}><button onClick={toggleSaved} disabled={favoriteBusy} aria-busy={favoriteBusy} aria-label={saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"} aria-pressed={saved}><Heart size={21} fill={saved ? "#ff3655" : "currentColor"}/></button><div ref={menuRoot} className={styles.moreWrap}><button onClick={() => setMenu(value => !value)} aria-label="Elan əməliyyatları" aria-expanded={menu}><MoreHorizontal size={23}/></button>{menu && <div className={styles.menu}><button onClick={share}><SiteIcon code="f14d"/>Paylaş</button><button onClick={() => { setMenu(false); setModal("Şikayət et"); }}><SiteIcon code="f071"/>Şikayət et</button></div>}</div></div></div>
    {!listing.inactive && <div className={styles.advertiseRow}>
      <button type="button" className={styles.advertise} disabled={session.loading} onClick={openPromotion}><Megaphone size={17} aria-hidden="true"/>Reklam et</button>
    </div>}
    <div className={styles.layout}><div className={styles.main}>
      {plate ? <PlateDetailMedia key={listing.id} plate={plate} videoStage={videoStage} videoButton={videoButton} />
        : mobileNumber ? <div className={styles.plateMedia}>
          {videoStage || <div className={styles.plateStage}><MobileNumberPreview number={mobileNumber} /></div>}
          {videoButton}
        </div> : <>
        {videoStage || <button className={styles.hero} onClick={() => setViewer(true)} aria-label="Şəkli tam ekranda aç"><img src={images[activeImage] || listing.image} alt={listing.title}/><span className={styles.counter}><SiteIcon code="f03e"/> {activeImage + 1} / {images.length}</span><span className={styles.maximize}><Maximize2 size={18}/></span><span className={styles.watermark}>axtar.az</span></button>}
        {videoButton}
        <div className={styles.thumbnails}>{images.map((src,index)=><button key={src} onClick={() => { setActiveImage(index); setShowVideo(false); }} aria-label={`${index+1}-ci şəkli göstər`} aria-pressed={activeImage===index}><img src={src} alt=""/></button>)}</div>
      </>}
      <dl className={styles.specs}><div><dt>Kateqoriya</dt><dd>{listing.category || "Qeyd edilməyib"}</dd></div><div><dt>Şəhər</dt><dd>{listing.location || "Qeyd edilməyib"}</dd></div>{!mobileNumber && <div><dt>Vəziyyət</dt><dd>Yeni</dd></div>}</dl>
      <ProductDescription key={listing.id} description={listing.description}/>
      {/* Banner of the panel placement "announcement_inner" */}
      <BannerSlot placement="announcement_inner" variant="inner"/>
      <div className={styles.stats}><span>Elan №<strong>{listing.id}</strong></span><span><Eye size={17}/><strong>{listing.views ?? 0}</strong> baxış</span><span><UserRound size={17}/><strong>{saved ? "Seçilmişlərdə" : "Seçilmişlərə əlavə et"}</strong></span><span><Clock size={17}/><strong>{listing.age || "Bu gün"}</strong></span></div>
    </div><aside className={styles.sidebar}>
      <section className={styles.seller}>{listing.price && <p className={styles.price}>{listing.price}</p>}<Link className={styles.sellerIdentity} href={sellerHref} aria-label="Elan sahibinin profilinə bax"><span className={styles.avatar}>{listing.seller?.image ? <img src={listing.seller.image} alt=""/> : <UserRound size={43}/>}</span><div><strong>{listing.seller?.name || "Elan sahibi"}</strong><BadgeCheck size={16} fill="#24c46b" color="#fff"/><span>Elan sahibi</span></div></Link><div className={styles.sellerButtons}><button type="button" onClick={toggleSaved} disabled={favoriteBusy} aria-busy={favoriteBusy} aria-pressed={saved}>{saved ? "İzlənir" : "İzlə"}</button><Link href={sellerHref}>Bütün elanlarına bax<ArrowRight size={17}/></Link></div><ProductContact phone={phone} phoneHref={phoneHref}/><Link className={styles.message} href={messageHref}><MessageCircle size={18} fill="currentColor"/>Mesaj yaz</Link></section>
      <section className={styles.address}>
        <h2>Ünvan</h2>
        <div className={styles.addressLine}>
          <MapPin size={19} aria-hidden="true"/>
          <p>{address}</p>
        </div>
        {hasCoordinates && <button type="button" className={styles.mapButton} onClick={() => setMap(true)}>
          Xəritədə bax<ArrowRight size={16} aria-hidden="true"/>
        </button>}
      </section>
      <section className={styles.safety}><span><ShieldCheck size={27}/></span><div><h2>Təhlükəsiz alış-veriş üçün məsləhətlər</h2><p>Ödəniş etməzdən əvvəl məhsulu yerində yoxlayın.</p><button onClick={() => setModal("Təhlükəsiz alış-veriş")}>Ətraflı oxu<ArrowRight size={16}/></button></div></section>
    </aside></div>
    <section className={styles.related}><h2>Oxşar elanlar</h2><div className={`listing-grid ${styles.relatedGrid}`}>{related.map(item => <ListingCard key={item.id} listing={item}/>)}</div></section>
    <div className={styles.mobileContact} aria-label="Satıcı ilə əlaqə">{phoneHref ? <a href={phoneHref}><Phone size={19}/>Zəng et</a> : <span>Nömrə qeyd edilməyib</span>}<Link href={messageHref}><MessageCircle size={19}/>Mesaj yaz</Link></div>
    {viewer && !plate && !mobileNumber && <ImageViewer images={images.map(src=>({src,alt:listing.title}))} initialIndex={activeImage} title={listing.title} onClose={() => setViewer(false)}/>}
    {map && hasCoordinates && <LocationDialog business={location} address={listing.address?.trim() || "Elana əlavə edilmiş xəritə nöqtəsi"} onClose={() => setMap(false)}/>}
    {notice && <button className={styles.toast} onClick={() => setNotice("")}>{notice}<X size={15}/></button>}
    {promote && <PromoteListingDialog listing={listing} onClose={() => setPromote(false)}/>}
    {modal && <dialog ref={dialog} className={styles.dialog} onCancel={() => setModal(null)}><div><h2>{modal}</h2><button onClick={() => setModal(null)} aria-label="Bağla"><X size={21}/></button></div>{modal === "Şikayət et" ? <form onSubmit={event => { event.preventDefault(); setModal(null); setNotice("Demo: şikayət forması qəbul edildi."); }}><label>Şikayətin səbəbi<select required defaultValue=""><option value="" disabled>Seçin</option><option>Yanlış məlumat</option><option>Təkrar elan</option><option>Digər</option></select></label><label>Əlavə məlumat<textarea rows={3}/></label><button className={styles.confirm}>Göndər</button></form> : <><p>Məhsulu yoxlayın, satıcının məlumatlarını dəqiqləşdirin və tanımadığınız şəxslərə əvvəlcədən ödəniş göndərməyin.</p><button className={styles.confirm} onClick={() => setModal(null)}>Bağla</button></>}</dialog>}
  </div></div>;
}
