"use client";

import { useViewedListings } from "./use-viewed-listings";
import { VideoPlayer } from "@/components/video-player";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AutoplayPreview } from "./listing-video-preview";
import { mediaSlots } from "@/features/uploads/media-order";
import { categoryHref } from "@/features/categories/category-url";
import Link from "next/link";
import { previousPage } from "./previous-page";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Phone,
  Link2,
  Share2,
  Eye,
  Heart,
  MapPin,
  Maximize2,
  MoreHorizontal,
  Megaphone,
  Pencil,
  ShieldCheck,
  Package,
  Truck,
  Shield,
  X,
} from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { LocationDialog } from "@/features/ownerships/business-location";
import { PriceHistory } from "@/features/plus/price-history";
import { useDiscount, discountLabel } from "./use-discount";
import { ListingAmount } from "./listing-amount";
import { openListingVisit, recordListingContact } from "./contact-events";
import { revealContact } from "@/features/contact-reveal/reveal-contact";
import { deliveryDetails } from "./delivery-options";
import { ProductContact, SellerProfile } from "./product-contact";
import { listingChatLink } from "./listing-contact";
import { ListingReport } from "./product-detail-report";
import { ListingCallHours } from "./listing-call-hours";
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

/** Default reason per status when the moderator wrote none */
const INACTIVE_TEXT: Record<string, string> = {
  PENDING: "Elanınız moderator tərəfindən yoxlanılır və təsdiqləndikdən sonra yayımlanacaq.",
  REWORK: "Etdiyiniz dəyişikliklər yoxlanılır, təsdiqləndikdən sonra elan yenidən yayımlanacaq.",
  REEDIT: "Elan təsdiqlənmədi. Zəhmət olmasa elanı düzəliş edib yenidən göndərin.",
  CANCELLED: "Elan qaydalara uyğun gəlmədiyi üçün ləğv edilib.",
  FINISHED: "Elanın müddəti bitib.",
};

function PlateDetailMedia({
  plate,
  videoStage,
  videoButton,
}: {
  plate: PlateNumber;
  videoStage: ReactNode;
  videoButton: ReactNode;
}) {
  return (
    <div className={styles.plateMedia}>
      {videoStage}
      <PlateViewer plate={plate} hidden={Boolean(videoStage)} />
      {videoButton}
    </div>
  );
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
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [description, expanded]);

  return (
    <section className={styles.description} aria-label="Elanın təsviri">
      <p id={id} ref={text} className={expanded ? undefined : styles.clamped}>
        {description?.trim() || "Təsvir əlavə edilməyib."}
      </p>
      {hasMore && (
        <button
          type="button"
          data-preview-toggle
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => {
            if (expanded) text.current?.parentElement?.scrollIntoView({ block: "start" });
            setExpanded(!expanded);
          }}
        >
          {expanded ? "Daha az göstər" : "Daha çox göstər"}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

function ListingPrice({ listing: source, mobile = false }: { listing: Listing; mobile?: boolean }) {
  const listing = useDiscount(source);
  if (!listing.price) {
    return listing.adType === "lost"
      ? <p className={mobile ? styles.mobilePrice : styles.price}><span className={styles.lostLabel}>İtkin</span></p>
      : null;
  }
  return (
    <p className={mobile ? styles.mobilePrice : styles.price}>
      <ListingAmount listing={listing} />
      {listing.oldPrice && listing.savings && <small className={styles.savings}>{listing.discountPercent && discountLabel(listing.discountPercent) + " · "}{listing.savings} qənaət</small>}
    </p>
  );
}

const purchaseFacts = new Map([
  ["Vəziyyət", Package],
  ["Çatdırılma", Truck],
  ["Zəmanət", Shield],
]);

function SpecValue({ value, href }: { value?: string; href?: string }) {
  return href ? <Link className={styles.specLink} prefetch={false} href={href}>{value}</Link> : value;
}

function PurchaseFacts({ listing, specs, specLinks, mobile = false }: { listing: Listing; specLinks?: Record<string, string>; specs: NonNullable<Listing["specs"]>; mobile?: boolean }) {
  const facts = specs.filter(fact => purchaseFacts.has(fact.label));
  if (!facts?.length || listing.adType !== "offer") return null;
  return (
    <dl className={mobile ? styles.mobileFacts : styles.facts} aria-label="Elan sahibinin məlumatları">
      {facts.map(({ label, value }) => {
        const Icon = purchaseFacts.get(label)!;
        return (
          <div key={label}>
            <dt><Icon size={16} aria-hidden="true" />{label}</dt>
            <dd><SpecValue value={value} href={specLinks?.[label]} />{listing.descriptionFacts?.includes(label) && <small> · mətnə əsasən</small>}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function listingPhoneHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return `tel:+${digits.startsWith("0") ? `994${digits.slice(1)}` : digits}`;
}

export function ProductDetail({
  specLinks,
  previewLayout,
  sample,
  listing,
  related,
  profileContactId,
  ownerCustomerId,
  promotionAvailable = false,
  resumePromotion = false,
}: {
  listing: Listing;
  specLinks?: Record<string, string>;
  previewLayout?: "desktop" | "mobile";
  sample?: { artwork: ReactNode };
  related: Listing[];
  profileContactId?: number;
  ownerCustomerId?: number;
  promotionAvailable?: boolean;
  resumePromotion?: boolean;
}) {
  const draft = Boolean(previewLayout);
  const router = useRouter();
  const session = useSession();
  const {
    saved,
    busy: favoriteBusy,
    toggle: toggleSaved,
  } = useFavorite("products", listing.id, {
    title: listing.title,
    image: listing.image || listing.images?.[0],
    href: sample ? `/sample-ad/${listing.slug}` : `/ad/${listing.slug}`,
  });
  const [menu, setMenu] = useState(false),
    [promote, setPromote] = useState(false),
    [viewer, setViewer] = useState(false),
    [map, setMap] = useState(false);
  const [modal, setModal] = useState<string | null>(null),
    [notice, setNotice] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [report, setReport] = useState<{ key: string; ticket: number }>();
  const reportKey = `${session.customer?.id}:${listing.id}`;
  const openedPromotion = useRef<string | null>(null);

  const own = ownerCustomerId !== undefined && (session.loading || session.customer?.id === ownerCustomerId);
  const canPromote = own && promotionAvailable && !listing.inactive && !session.loading && !session.error;

  useEffect(() => {
    if (!canPromote) {
      setPromote(false);
      return;
    }
    if (!resumePromotion || openedPromotion.current === listing.id) return;
    openedPromotion.current = listing.id;
    const current = new URL(window.location.href);
    current.searchParams.delete("promote");
    window.history.replaceState(window.history.state, "", current);
    setPromote(true);
  }, [resumePromotion, canPromote, listing.id]);

  const [selectedImage, setActiveImage] = useState<number | null>(null);
  /** The full video of the ad plays in place of the big photo after "Videoya bax" */
  const [showVideo, setShowVideo] = useState(false);
  const images = [...new Set(listing.images?.length ? listing.images : listing.image ? [listing.image] : [])];
  const media = mediaSlots(images, listing.video?.url ? listing.video : undefined);
  const videoSlot = media.indexOf(null);
  const videoOnlyDraft = draft && !images.length && !!listing.video?.url;
  const videoFirst = (videoOnlyDraft || (listing.video?.position === 0 && images.length > 0)) && !!listing.video?.url
    && !listing.registrationPlate && !listing.mobileNumber;
  const showCover = videoFirst && selectedImage === null && !showVideo;
  const activeImage = selectedImage !== null && selectedImage < images.length ? selectedImage : 0;
  const activeSlot = videoSlot >= 0 && activeImage >= videoSlot ? activeImage + 1 : activeImage;
  const cover = listing.video?.posterUrl || images[0];
  useEffect(() => {
    setActiveImage(null);
    setShowVideo(false);
  }, [listing.id, videoFirst, cover, images.length]);
  const plate = listing.registrationPlate;
  const mobileNumber = listing.mobileNumber;
  const playback = useRef(0);
  useEffect(() => {
    setShowVideo(false);
    playback.current = 0;
  }, [listing.video?.url]);
  const thumbnails = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLButtonElement>(null);
  const nextImage = images.length > 1 ? images[(activeImage + 1) % images.length] : undefined;
  useEffect(() => {
    if (nextImage && !plate && !mobileNumber) {
      const image = new Image();
      image.src = nextImage;
    }
  }, [nextImage, plate, mobileNumber]);
  const videoStage = showVideo && listing.video?.url && (
    <div className={videoStyles.stage}>
      <VideoPlayer
        src={listing.video.url}
        onTimeUpdate={event => { playback.current = event.currentTarget.currentTime; }}
        onLoadedMetadata={event => {
          if (playback.current < event.currentTarget.duration) event.currentTarget.currentTime = playback.current;
        }}
        onEnded={() => { playback.current = 0; }}
        poster={videoFirst ? cover : listing.video.posterUrl}
        autoPlay
        preload="auto"
        aria-label={`${listing.title} — video`}
      />
    </div>
  );
  const videoButton = listing.video?.url && (
    <button
      type="button"
      className={`${videoStyles.watch} ${showVideo ? videoStyles.watchActive : ""}`}
      data-preview-toggle
      onClick={() => setShowVideo((value) => !value)}
      aria-pressed={showVideo}
    >
      {showVideo ? (
        <>
          <ImageIcon size={18} />
          {plate || mobileNumber ? "Nömrəyə qayıt" : "Şəkillərə qayıt"}
        </>
      ) : (
        <>
          <PlayCircle size={19} />
          Videoya bax
        </>
      )}
    </button>
  );
  // The api hides the number: "Nömrəni göstər" loads it (encrypted, reCAPTCHA when someone opens too many)
  const [revealedPhone, setRevealedPhone] = useState("");
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [phoneVisible, setPhoneVisible] = useState(false);
  useEffect(() => {
    setRevealedPhone("");
    setPhoneError("");
    setPhoneVisible(false);
  }, [listing.id]);
  useViewedListings(draft || listing.inactive || own ? undefined : listing);
  const counted = !draft && !sample;
  useEffect(() => counted ? openListingVisit(listing.id) : undefined, [counted, listing.id]);
  function sampleContact() {
    setNotice("Bu sınaq elanında zəng və mesajlaşma bağlıdır.");
  }
  const phone = sample ? "" : listing.phone || revealedPhone;
  const hasPhone = draft || Boolean(sample) || Boolean(phone) || Boolean(listing.hasPhone && (profileContactId || /^[1-9]\d*$/.test(listing.id)));
  const phoneHref = listingPhoneHref(phone);
  const messageHref = profileContactId
    ? `/ownerships/${profileContactId}#business-contact`
    : listingChatLink(listing.id, listing.slug);
  const details = deliveryDetails(listing.description, listing.specs);
  const specs = [
    { label: "Kateqoriya", value: listing.category },
    ...details.specs.filter(fact => listing.adType !== "offer" || !purchaseFacts.has(fact.label)),
    { label: "Şəhər", value: listing.location },
    { label: "Metro", value: listing.subway },
  ].filter((item) => item.value);

  async function revealPhone(call: boolean) {
    if (draft) return;
    if (sample) return sampleContact();
    if (phoneBusy) return;
    let shown = phone;
    if (!shown) {
      setPhoneBusy(true);
      setPhoneError("");
      const result = profileContactId
        ? await revealContact("ownership", profileContactId)
        : await revealContact("product", Number(listing.id));
      setPhoneBusy(false);
      if ("error" in result) return setPhoneError(result.error);
      shown = result.phones[0]?.display ?? "";
      if (!listingPhoneHref(shown)) return setPhoneError("Nömrə tapılmadı.");
      setRevealedPhone(shown);
    }
    if (!call) setPhoneVisible(true);
    void recordListingContact(listing.id, call ? "call" : "view");
    if (call) window.location.href = listingPhoneHref(shown);
  }

  const actions = (mobile = false) => own && !draft ? (
    <div className={mobile ? styles.mobileContact : styles.contact} role="group" aria-label="Elanı idarə et">
      <Link prefetch={false} href={`/ad/create?type=${listing.adType || "offer"}&edit=${encodeURIComponent(listing.id)}`}>
        <Pencil size={17} />
        Redaktə et
      </Link>
      {promotionAvailable && !listing.inactive && (
        <button type="button" disabled={!canPromote} onClick={() => setPromote(true)}>
          <Megaphone size={18} />
          Reklam et
        </button>
      )}
    </div>
  ) : (
    <ProductContact phone={phone} phoneHref={phoneHref} messageHref={messageHref} messageLabel={profileContactId ? "Əlaqə saxla" : undefined} mobile={mobile}
      preview={draft} available={hasPhone} busy={phoneBusy} error={phoneError}
      revealed={phoneVisible}
      onSampleContact={sample ? sampleContact : undefined}
      onReveal={revealPhone}
      onCall={() => void recordListingContact(listing.id, "call")} />
  );
  const menuRoot = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
  }, [modal]);
  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => {
      if (!menuRoot.current?.contains(event.target as Node)) {
        setMenu(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        menuRoot.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  useEffect(() => {
    if (!sample || !notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [sample, notice]);
  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Kopyalandı.");
    } catch {
      window.prompt("Mətni kopyalayın", text);
    }
  }
  const listingUrl = () => new URL(window.location.pathname, window.location.origin).href;
  async function share() {
    setMenu(false);
    const url = listingUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: listing.title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyText(url);
  }
  const saveButton = !own && (
    <button
      className={styles.saveButton}
      onClick={toggleSaved}
      disabled={favoriteBusy}
      aria-busy={favoriteBusy}
      aria-label={saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"}
      aria-pressed={saved}
    >
      <Heart size={21} fill={saved ? "currentColor" : "none"} />
    </button>
  );
  const location = { title: listing.title, latitude: listing.latitude, longitude: listing.longitude };
  const hasCoordinates = listing.latitude !== undefined && listing.longitude !== undefined;
  const address =
    listing.address?.trim() ||
    [listing.location, listing.subway].filter(Boolean).join(" · ") ||
    (hasCoordinates ? "Elanın xəritə nöqtəsi" : "Ünvan qeyd edilməyib");
  return (
    <div className={styles.screen} data-product-detail data-preview-layout={previewLayout}>
      <div className={`page-shell-wide ${styles.page}`}>
        <div className={styles.path}>
          <div className={styles.mobileBackRow}>
            <button
              type="button"
              className={styles.mobileBack}
              aria-label="Geri qayıt"
              onClick={() => {
                if (previousPage()) router.back();
                else router.replace("/");
              }}
            >
              <ArrowLeft size={25} />
            </button>
          </div>
          <nav className={styles.breadcrumb} aria-label="Səhifə yolu">
            <Link prefetch={false} href="/">Ana səhifə</Link>
            <ChevronRight size={14} />
            {draft && listing.previewCategoryPath?.length ? (
              listing.previewCategoryPath.map((title, index, path) => (
                <span key={index}>{title}{index < path.length - 1 && " › "}</span>
              ))
            ) : listing.breadcrumb?.length ? (
              listing.breadcrumb.map((item, index) => (
                <span key={item.id}>
                  <Link prefetch={false} href={categoryHref(item)} onClick={event => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    const source = previousPage();
                    if (source?.pathname !== "/full-search" || source.searchParams.get("category") !== String(item.id)) return;
                    event.preventDefault();
                    router.back();
                  }}>{item.title}</Link>
                  {index < listing.breadcrumb!.length - 1 && " › "}
                </span>
              ))
            ) : (
              <Link prefetch={false} href="/full-search">{listing.category || "Elanlar"}</Link>
            )}
          </nav>
        </div>
        {listing.inactive && (
          <div className={styles.inactiveNotice} role="alert">
            <AlertTriangle size={22} />
            <div>
              <strong>Bu elan aktiv deyil{listing.inactive.label ? ` — ${listing.inactive.label}` : ""}</strong>
              <p>
                {listing.inactive.reason ||
                  INACTIVE_TEXT[listing.inactive.status] ||
                  "Elan hazırda saytda göstərilmir."}
              </p>
              <span>Elanı yalnız siz görürsünüz.</span>
            </div>
          </div>
        )}
        <div className={styles.titleRow}>
          <div className={styles.titleCopy}>
            <ListingPrice listing={listing} mobile />
            <h1>{listing.title}</h1>
            {!draft && <PriceHistory listing={listing} mobile sample={!!sample}/>}
          </div>
          <div className={styles.topActions}>
            {saveButton}
            <div ref={menuRoot} className={styles.moreWrap}>
              <button
                onClick={() => setMenu((value) => !value)}
                aria-label="Elan əməliyyatları"
                aria-expanded={menu}
              >
                <MoreHorizontal size={23} />
              </button>
              {menu && (
                <div className={styles.menu}>
                  <button onClick={share}>
                    <Share2 size={17} />
                    Paylaş
                  </button>
                  <button type="button" onClick={() => { setMenu(false); void copyText(listingUrl()); }}>
                    <Link2 size={17} />
                    Linki kopyala
                  </button>
                  {canPromote && (
                    <button type="button" onClick={() => { setMenu(false); setPromote(true); }}>
                      <Megaphone size={17} />
                      Reklam alətləri
                    </button>
                  )}
                  {!own && !sample && !profileContactId && (
                    <button
                      onClick={() => {
                        setMenu(false);
                        if (!session.customer) openLoginModal();
                        else setModal("Şikayət et");
                      }}
                    >
                      <AlertTriangle size={17} />
                      Şikayət et
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <PurchaseFacts specLinks={specLinks} listing={listing} specs={details.specs} mobile />
        <div className={styles.layout}>
          <div className={styles.main}>
            {plate ? (
              <PlateDetailMedia key={`plate-${listing.id}`} plate={plate} videoStage={videoStage} videoButton={videoButton} />
            ) : mobileNumber ? (
              <div className={styles.plateMedia}>
                {videoStage || (
                  <div className={styles.plateStage}>
                    <MobileNumberPreview number={mobileNumber} />
                  </div>
                )}
                {videoButton}
              </div>
            ) : (
              <div className={styles.media} data-preview-media={draft || undefined}>
                {videoStage || (showCover && listing.video && (
                  <button type="button" data-preview-toggle data-video-cover="" className={videoStyles.cover}
                    aria-label="Videonu səslə aç" onClick={() => setShowVideo(true)}>
                    {cover ? <img src={cover} alt=""/> : <video src={listing.video.url} muted playsInline preload="auto" aria-hidden="true"/>}
                    {listing.video.autoplay && cover && <AutoplayPreview key={listing.video.previewUrl} video={listing.video}/>}
                    <span><PlayCircle size={22}/>Videoya bax</span>
                  </button>
                )) ||
                  (images.length > 0 ? (
                    <button
                      ref={hero}
                      className={styles.hero}
                      disabled={draft}
                      onClick={() => setViewer(true)}
                      aria-label={draft ? listing.title : "Şəkli tam ekranda aç"}
                    >
                      <img src={images[activeImage]} alt={listing.title} />
                      {media.length > 1 && (
                        <span className={styles.counter}>
                          <ImageIcon size={14} /> {activeSlot + 1} / {media.length}
                        </span>
                      )}
                      {!draft && <span className={styles.maximize}><Maximize2 size={18} /></span>}
                      <span className={styles.watermark}>axtar.az</span>
                    </button>
                  ) : (
                    sample ? <div className={styles.sampleImage}>{sample.artwork}</div> :
                    <div className={styles.noImage} role="img" aria-label="Şəkil yoxdur">
                      <ImageIcon size={38} />
                    </div>
                  ))}
                {media.length < 2 && !showCover && videoButton}
                {media.length > 1 && (
                  <div ref={thumbnails} className={styles.thumbnails} aria-label="Elanın qalereyası">
                    {media.map((src, index) => src === null ?
                      <button key="video" type="button" data-preview-toggle data-video-thumbnail=""
                        className={styles.videoThumb} aria-label="Videoya bax" aria-pressed={showVideo || showCover}
                        onClick={() => setShowVideo(true)}>
                        {videoFirst ? <img src={cover} alt=""/> : draft && listing.video?.url?.startsWith("blob:") && !listing.video.posterUrl ?
                          <video src={listing.video.url} muted playsInline preload="metadata" aria-hidden="true"/> :
                          listing.video?.posterUrl && <img src={listing.video.posterUrl} alt=""/>}
                        <PlayCircle size={26} aria-hidden="true"/>
                      </button> :
                      <button
                        key={src} type="button"
                        data-preview-toggle={draft || undefined}
                        onClick={() => {
                          setActiveImage(videoSlot >= 0 && index > videoSlot ? index - 1 : index);
                          setShowVideo(false);
                        }}
                        aria-label={`Şəkli göstər · ${index + 1} / ${media.length}`}
                        aria-pressed={!showVideo && !showCover && activeSlot === index}
                      >
                        <img src={src} alt="" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            {specs.length > 0 && (
              <dl className={styles.specs} aria-label="Elanın xüsusiyyətləri">
                {specs.map(({ label, value }, index) => (
                  <div key={`${label}-${index}`}>
                    <dt>{label}</dt>
                    <dd><SpecValue value={value} href={specLinks?.[label]} />{listing.descriptionFacts?.includes(label) && <small> · mətnə əsasən</small>}</dd>
                  </div>
                ))}
              </dl>
            )}
            <ProductDescription key={listing.id} description={details.description} />
            {/* Banner of the panel placement "announcement_inner" */}
            {!draft && !profileContactId && <>
            {!sample && <div className={styles.innerAd}><BannerSlot placement="announcement_inner" variant="inner" /></div>}
            <div className={styles.stats}>
              {sample ? <span className={styles.sampleLabel}>Sınaq elanı</span> : <button type="button" className={styles.copyId} onClick={() => void copyText(listing.id)}
                aria-label={`Elan nömrəsini kopyala, ${listing.id}`}>Elan №{listing.id}</button>}
              {listing.updatedDate && <span>Yenilənib · {listing.updatedDate}</span>}
              {listing.views !== undefined && (
                <span>
                  <Eye size={15} />
                  {listing.views} baxış
                </span>
              )}
              {listing.age && (
                <span>
                  <Clock size={15} />
                  Dərc edilib · {listing.age}
                </span>
              )}
            </div>
            </>}
          </div>
          <aside className={styles.sidebar}>
            <section className={styles.seller} id={sample ? "elan-sahibi" : undefined}>
              <ListingPrice listing={listing} />
              {!draft && <PriceHistory listing={listing} sample={!!sample}/>}
              <PurchaseFacts specLinks={specLinks} listing={listing} specs={details.specs} />
              {!own && hasPhone && listing.callSchedule && <ListingCallHours schedule={listing.callSchedule}/>}
              {actions()}
              <SellerProfile sample={!!sample} key={listing.seller?.href} seller={listing.seller} own={own} preview={draft}
                business={sample ? listing.sellerType === "business" : draft ? Boolean(listing.business) : undefined}
                fallbackName={listing.sellerName || "Elan sahibi"} />
              {(draft || !own) && hasPhone && (
                <div className={styles.mobileSellerPhone} aria-live="polite">
                  {!draft && phoneVisible && phoneHref ? (
                    <>
                      <a href={phoneHref} onClick={() => void recordListingContact(listing.id, "call")}>
                        <Phone size={17} aria-hidden="true" />
                        <bdi dir="ltr">{phone}</bdi>
                      </a>
                      <button type="button" aria-label="Nömrəni kopyala" onClick={() => void copyText(phone)}>
                        <Copy size={17} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={draft ? undefined : () => void revealPhone(false)} disabled={draft || phoneBusy} aria-busy={phoneBusy}>
                      <Phone size={17} aria-hidden="true" />
                      {phoneBusy ? "Yüklənir…" : "Nömrəni göstər"}
                    </button>
                  )}
                </div>
              )}
            </section>
            {(hasCoordinates || listing.address || listing.location || listing.subway) && (
              <section className={styles.address}>
                <h2>Ünvan</h2>
                <div className={styles.addressLine}>
                  <MapPin size={19} aria-hidden="true" />
                  <p>{address}</p>
                </div>
                {(hasCoordinates || listing.address?.trim()) && (
                  <button type="button" className={styles.mapButton} onClick={() => setMap(true)}>
                    Xəritədə bax
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </section>
            )}
            {!own && <section className={styles.safety}>
              <span>
                <ShieldCheck size={27} />
              </span>
              <div>
                <h2>Təhlükəsiz alış-veriş üçün məsləhətlər</h2>
                <p>Öncədən beh göndərməyin. Ödənişi öz bank tətbiqinizdə yoxlayın.</p>
                <button onClick={() => setModal("Təhlükəsiz alış-veriş")}>
                  Ətraflı oxu
                  <ArrowRight size={16} />
                </button>
              </div>
            </section>}
          </aside>
        </div>
        {related.length > 0 && (
          <section className={styles.related}>
            <h2>Oxşar elanlar</h2>
            <div className="listing-grid feed-grid">
              {related.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
        {actions(true)}
        {viewer && !plate && !mobileNumber && (
          <ImageViewer
            images={images.map((src) => ({ src, alt: listing.title }))}
            initialIndex={activeImage}
            title={listing.title}
            onClose={() => {
              setViewer(false);
              requestAnimationFrame(() => (thumbnails.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') || hero.current)?.focus({preventScroll: true}));
            }}
          />
        )}
        {map && (hasCoordinates || listing.address?.trim()) && (
          <LocationDialog
            business={location}
            address={listing.address?.trim() || `${listing.latitude}, ${listing.longitude}`}
            onClose={() => setMap(false)}
          />
        )}
        {notice && (
          <button className={styles.toast} aria-live="polite" onClick={() => setNotice("")}>
            {notice}
            <X size={15} />
          </button>
        )}
        {canPromote && promote && <PromoteListingDialog listing={listing} onClose={() => setPromote(false)} />}
        {modal && (
          <dialog ref={dialog} aria-label={modal} className={styles.dialog} onCancel={event => reportBusy ? event.preventDefault() : setModal(null)}>
            <div>
              <h2>{modal}</h2>
              <button disabled={reportBusy} onClick={() => setModal(null)} aria-label="Bağla">
                <X size={21} />
              </button>
            </div>
            {modal === "Şikayət et" ? (
              <ListingReport
                key={reportKey}
                listing={listing}
                ticket={report?.key === reportKey ? report.ticket : undefined}
                onCreated={ticket => setReport({ key: reportKey, ticket })}
                onBusy={setReportBusy}
              />
            ) : (
              <>
                <p>
                  Məhsulu yoxlayın, satıcının məlumatlarını dəqiqləşdirin və tanımadığınız şəxslərə əvvəlcədən
                  ödəniş göndərməyin.
                </p>
                <button className={styles.confirm} onClick={() => setModal(null)}>
                  Bağla
                </button>
              </>
            )}
          </dialog>
        )}
      </div>
    </div>
  );
}
