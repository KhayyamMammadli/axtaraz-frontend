"use client";

import { academyProgram } from "@/features/ownerships/academy-programs";
import { ListingTypeBadge } from "./listing-type-badge";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { Heart, Pencil, Play, Rocket, Trash2 } from "lucide-react";
import type { Listing, ListingVideo } from "./data";
import "./listing-video.css";
import { observePreview } from "./listing-preview-playback";
import { useListingServices } from "./use-listing-services";
import { ListingLevelIcon } from "./listing-level-icon";
import { AD_TYPE_CONFIG, parseAdType } from "./ad-types";
import { ListingAmount } from "./listing-amount";
import { useFavorite } from "@/features/favorites/favorites-store";
import { SampleArtwork } from "./sample-artwork";
import { PlatePreview } from "./plate-preview";
import { MobileNumberPreview } from "./mobile-number-preview";
import { localMobileNumberText, mobileNumberCardTitle } from "./mobile-numbers";
import type { PlateLayout } from "./registration-plates";
import plateStyles from "./plate-preview.module.css";
import searchStyles from "@/features/search/search-feedback.module.css";

type ListingCardProps = { listing: Listing; profileId?: number; badges?: string[]; favoriteRemoval?: boolean; premiumBox?: boolean; onEdit?: () => void; onDelete?: () => void; onPromote?: () => void; preview?: { plateLayout?: PlateLayout };
  /** The card is in the first screen (first home feed cards): its photo is the LCP image, it loads at once */
  priority?: boolean };

/**
 * The silent 10 second preview of a premium ad's video, a loop over the photo. It plays only while the card is on the
 * screen (and not when the visitor asked the system for less motion); the click goes to the ad under it.
 */
function AutoplayPreview({ video }: { video: ListingVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (element) return observePreview(element);
  }, [video.previewUrl]);
  return <video ref={ref} className="listing-video-preview" src={video.previewUrl} poster={video.posterUrl} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />;
}

export function ListingCard({ listing, profileId, badges = AD_TYPE_CONFIG[parseAdType(listing.adType)].badge ? [AD_TYPE_CONFIG[parseAdType(listing.adType)].badge!] : [], favoriteRemoval = false, premiumBox = true, onEdit, onDelete, onPromote, preview: previewOptions, priority = false }: ListingCardProps) {
  const sample = process.env.NODE_ENV === "development" && /^sample-\d+-\d+$/.test(listing.slug);
  // Local samples use the standard detail page with browser-only favorites. Other previews remain non-interactive.
  const preview = sample ? undefined : previewOptions;
  const localHref = sample ? `/sample-ad/${listing.slug}` : `/ad/${listing.slug}`;
  const program = academyProgram(profileId, listing);
  const href = program ?? localHref;
  const target = program ? "_self" : "_blank";
  const visibleBadges = sample ? ["Sınaq elanı"] : badges;
  const { saved, busy, toggle, remove } = useFavorite("products", listing.id, { title: listing.title, image: listing.image || listing.images?.[0], href: localHref });
  const levels = useListingServices(listing);
  /** Hover gallery: moving the mouse left-right over the photo shows the ad's first 5 images */
  const photos = Array.from(new Set([listing.image, ...(listing.images || [])].filter(Boolean))).slice(0, 5);
  const [photoIndex, setPhotoIndex] = useState(0);
  const plate = listing.registrationPlate;
  const mobileNumber = listing.mobileNumber;
  const cardTitle = mobileNumber ? mobileNumberCardTitle(listing.title, mobileNumber).trim() || "Mobil nömrə" : listing.title;
  const numberArtwork = plate ? <PlatePreview plate={plate} layout={previewOptions?.plateLayout ?? "long"} compact />
    : mobileNumber ? <MobileNumberPreview number={mobileNumber} compact /> : null;
  function pickPhoto(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || photos.length < 2) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const index = Math.min(photos.length - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * photos.length)));
    if (index !== photoIndex) setPhotoIndex(index);
  }
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  function movePhoto(delta: number) {
    setPhotoIndex(index => (index + delta + photos.length) % photos.length);
  }
  function openListing(event: MouseEvent<HTMLAnchorElement>) {
    if (swiped.current && event.detail && event.currentTarget.closest(".listing-photo")) {
      swiped.current = false;
      event.preventDefault();
      return;
    }
    if (program && event.currentTarget.href === program) return;
    if (!window.matchMedia("(min-width: 768px)").matches && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) event.currentTarget.target = "_self";
    else event.currentTarget.target = "_blank";
  }
  // Premium ads get their own box and the word "Premium" in every list but the home page (there they come first instead)
  const boxed = premiumBox && levels.includes("premium");
  const playing = Boolean(listing.video?.autoplay);
  const gallery = !playing && !numberArtwork && photos.length > 1;
  // Generated artwork uses the same media slot as an uploaded listing photo.
  const cover = numberArtwork ? <div className={plateStyles.listingVisual} data-mobile-number={mobileNumber && !plate || undefined}>{numberArtwork}</div>
    : sample ? <SampleArtwork categoryId={Number(listing.slug.split("-")[1])} />
    : <img src={photos[photoIndex] || listing.image} alt={listing.title} width={350} height={304} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} />;
  return <article className={boxed ? "listing-card listing-card--premium" : levels.includes("vip") ? "listing-card listing-card--vip" : "listing-card"}>
    {!preview && <Link className="listing-hit-area" href={href} prefetch={false} tabIndex={-1} aria-hidden="true"
      target={target} rel="noopener noreferrer" onClick={openListing} />}
    <div className="listing-photo" onPointerMove={playing || numberArtwork ? undefined : pickPhoto} onPointerLeave={event => { if (event.pointerType === "mouse") setPhotoIndex(0); }}>
      {preview ? cover : <Link href={href} prefetch={false} target={target} rel="noopener noreferrer" onClick={openListing}
        style={gallery ? { touchAction: "pan-y pinch-zoom" } : undefined}
        onPointerDown={event => {
          swiped.current = false;
          start.current = gallery && event.isPrimary && event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
        }}
        onPointerCancel={() => { start.current = null; }}
        onPointerUp={event => {
          const origin = start.current;
          start.current = null;
          if (!origin) return;
          const dx = event.clientX - origin.x;
          if (Math.abs(dx) > Math.max(36, Math.abs(event.clientY - origin.y) * 1.25)) {
            swiped.current = true;
            movePhoto(dx < 0 ? 1 : -1);
          }
        }}
        onKeyDown={event => {
          if (!gallery || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
          event.preventDefault();
          movePhoto(event.key === "ArrowRight" ? 1 : -1);
        }}
        aria-label={gallery ? `${listing.title} · ${photoIndex + 1} / ${photos.length}` : mobileNumber ? `Mobil nömrə ${localMobileNumberText(mobileNumber)}` : listing.title}>{cover}</Link>}
      {!numberArtwork && playing && listing.video && <AutoplayPreview video={listing.video} />}
      {!numberArtwork && listing.video && <span className="listing-video-badge"><Play size={11} aria-hidden="true" />Video</span>}
      {!numberArtwork && photos.length > 1 && !playing && <div className="listing-photo-dots" aria-hidden="true">{photos.map((photo, index) => <span key={photo} className={index === photoIndex ? "is-active" : ""} />)}</div>}
      {visibleBadges.length > 0 && <div className="listing-badges">
        {visibleBadges.map(label => <ListingTypeBadge key={label} label={label} />)}
      </div>}
      {(onEdit || onDelete || onPromote) && <div className="listing-owner-actions">
        {onPromote && <button type="button" onClick={onPromote} aria-label="Elanı reklam et" title="Reklam et"><Rocket size={17}/></button>}
        {onEdit && <button type="button" onClick={onEdit} aria-label="Elanı redaktə et"><Pencil size={17}/></button>}
        {onDelete && <button type="button" onClick={onDelete} aria-label="Elanı sil"><Trash2 size={17}/></button>}
      </div>}
      {preview ? <span className="favorite-button" aria-hidden="true"><Heart size={19} fill="currentColor" /></span>
        : <button className={`favorite-button ${saved ? "is-saved" : ""}`} type="button" aria-label={favoriteRemoval ? "Favoritlərdən sil" : saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"} disabled={busy} aria-busy={busy} aria-pressed={saved} onClick={event => void (favoriteRemoval ? remove() : toggle(event))}><Heart size={19} fill="currentColor" /></button>}
    </div>
    <div className="listing-info" data-excerpt={Boolean(listing.searchExcerpt) || undefined}>
      <p className="listing-price" title={listing.price}><ListingAmount listing={listing} /></p>
      {(cardTitle || listing.business) && <div className={`listing-title${listing.business ? " listing-title--business" : ""}`}>
        {listing.business && <span className="listing-business-prefix">
          <Link className="listing-business" href={listing.business.href ?? `/ownerships/${listing.business.id}`} prefetch={false} target="_blank" rel="noopener noreferrer" title={listing.business.name} onClick={openListing}>
            {listing.business.featured && <img src="/img/featured-business-badge.svg" alt="Seçilmiş biznes" width="14" height="14" />}
            <span>{listing.business.name}</span>
          </Link>{cardTitle && <span className="listing-title-separator" aria-hidden="true">·</span>}
        </span>}
        {cardTitle && (preview ? <span className="listing-title-link">{cardTitle}</span>
          : <Link className="listing-title-link" title={cardTitle} href={href} prefetch={false} target={target} rel="noopener noreferrer" onClick={openListing}>{cardTitle}</Link>)}
      </div>}
      {listing.searchExcerpt && <p className={searchStyles.excerpt}>
        <span className="sr-only">Təsvirdə uyğunluq </span>
        {listing.searchExcerpt.before}<mark>{listing.searchExcerpt.match}</mark>{listing.searchExcerpt.after}
      </p>}
      <div className="listing-meta">
        {(listing.location || listing.age) && (
          <span className="listing-meta-text">
            {listing.location && (
              <span className="listing-location" title={listing.location}>
                <span className="listing-location-label">{listing.location}</span>
              </span>
            )}
            {listing.location && listing.age && <i aria-hidden="true" />}
            {listing.age && <span className="listing-age">{listing.age}</span>}
          </span>
        )}
        {levels.length > 0 && <span className="listing-markers">{levels.map(level => <ListingLevelIcon key={level} level={level}/>)}</span>}
      </div>
    </div>
    {boxed && <div className="listing-premium-label">Premium</div>}
  </article>;
}
