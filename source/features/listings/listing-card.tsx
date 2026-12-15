"use client";

import { SearchMark } from "@/components/search-mark";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { Heart, Pencil, Play, Rocket, Trash2 } from "lucide-react";
import type { Listing, ListingVideo } from "./data";
import "./listing-video.css";
import { isListingLevel, ListingLevelIcon } from "./listing-level-icon";
import { AD_TYPE_CONFIG, parseAdType } from "./ad-types";
import { useFavorite } from "@/features/favorites/favorites-store";
import { SampleArtwork } from "./sample-artwork";
import { PlatePreview } from "./plate-preview";
import { MobileNumberPreview } from "./mobile-number-preview";
import { localMobileNumberText, mobileNumberCardTitle } from "./mobile-numbers";
import type { PlateLayout } from "./registration-plates";
import plateStyles from "./plate-preview.module.css";

type ListingCardProps = { listing: Listing; badges?: string[]; favoriteRemoval?: boolean; premiumBox?: boolean; onEdit?: () => void; onDelete?: () => void; onPromote?: () => void; preview?: { plateLayout?: PlateLayout } };

/**
 * The silent 10 second preview of a premium ad's video, a loop over the photo. It plays only while the card is on the
 * screen (and not when the visitor asked the system for less motion); the click goes to the ad under it.
 */
function AutoplayPreview({ video }: { video: ListingVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void element.play().catch(() => undefined);
      else element.pause();
    }, { threshold: 0.4 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <video ref={ref} className="listing-video-preview" src={video.previewUrl} poster={video.posterUrl} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />;
}

export function ListingCard({ listing, badges = AD_TYPE_CONFIG[parseAdType(listing.adType)].badge ? [AD_TYPE_CONFIG[parseAdType(listing.adType)].badge!] : [], favoriteRemoval = false, premiumBox = true, onEdit, onDelete, onPromote, preview }: ListingCardProps) {
  const sample = process.env.NODE_ENV === "development" && /^sample-\d+-\d+$/.test(listing.slug);
  const href = sample ? `/sample-ad/${listing.slug}` : `/ad/${listing.slug}`;
  const visibleBadges = sample ? ["Sınaq elanı"] : badges;
  const { saved, busy, toggle, remove } = useFavorite("products", Number(listing.id), { title: listing.title, image: listing.image || listing.images?.[0], href });
  const levelMarker = isListingLevel(listing.level) ? listing.level : undefined;
  /** Hover gallery: moving the mouse left-right over the photo shows the ad's first 5 images */
  const photos = Array.from(new Set([listing.image, ...(listing.images || [])].filter(Boolean))).slice(0, 5);
  const [photoIndex, setPhotoIndex] = useState(0);
  const plate = listing.registrationPlate;
  const mobileNumber = listing.mobileNumber;
  const cardTitle = mobileNumber ? mobileNumberCardTitle(listing.title, mobileNumber).trim() || "Mobil nömrə" : listing.title;
  const numberArtwork = plate ? <PlatePreview plate={plate} layout={preview?.plateLayout ?? "long"} compact />
    : mobileNumber ? <MobileNumberPreview number={mobileNumber} compact /> : null;
  function pickPhoto(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || photos.length < 2) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const index = Math.min(photos.length - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * photos.length)));
    if (index !== photoIndex) setPhotoIndex(index);
  }
  function openListing(event: MouseEvent<HTMLAnchorElement>) {
    if (!window.matchMedia("(min-width: 768px)").matches && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) event.currentTarget.target = "_self";
    else event.currentTarget.target = "_blank";
  }
  // Premium ads get their own box and the word "Premium" in every list but the home page (there they come first instead)
  const boxed = premiumBox && listing.level === "premium";
  const playing = Boolean(listing.video?.autoplay);
  // Generated artwork uses the same media slot as an uploaded listing photo.
  const cover = numberArtwork ? <div className={plateStyles.listingVisual}>{numberArtwork}</div>
    : sample ? <SampleArtwork categoryId={Number(listing.slug.split("-")[1])} />
    : <img src={photos[photoIndex] || listing.image} alt={listing.title} loading="lazy" />;
  return <article className={boxed ? "listing-card listing-card--premium" : listing.level === "vip" ? "listing-card listing-card--vip" : "listing-card"}>
    <div className="listing-photo" onPointerMove={playing || numberArtwork ? undefined : pickPhoto} onPointerLeave={() => setPhotoIndex(0)}>
      {preview ? cover : <Link href={href} prefetch={false} target="_blank" rel="noopener noreferrer" onClick={openListing}
        aria-label={mobileNumber ? `Mobil nömrə ${localMobileNumberText(mobileNumber)}` : listing.title}>{cover}</Link>}
      {!numberArtwork && playing && listing.video && <AutoplayPreview video={listing.video} />}
      {!numberArtwork && listing.video && <span className="listing-video-badge"><Play size={11} aria-hidden="true" />Video</span>}
      {!numberArtwork && photos.length > 1 && !playing && <div className="listing-photo-dots" aria-hidden="true">{photos.map((photo, index) => <span key={photo} className={index === photoIndex ? "is-active" : ""} />)}</div>}
      {visibleBadges.length > 0 && <div className="listing-badges">{visibleBadges.map((badge) => <span key={badge}>{badge === "AXTARILIR" && <SearchMark size={13} className="listing-badge-icon"/>}{badge === "İTKİN" && <i className="listing-badge-icon" aria-hidden="true">{"\uf06a"}</i>}{badge}</span>)}</div>}
      {(onEdit || onDelete || onPromote) && <div className="listing-owner-actions">
        {onPromote && <button type="button" onClick={onPromote} aria-label="Elanı reklam et" title="Reklam et"><Rocket size={17}/></button>}
        {onEdit && <button type="button" onClick={onEdit} aria-label="Elanı redaktə et"><Pencil size={17}/></button>}
        {onDelete && <button type="button" onClick={onDelete} aria-label="Elanı sil"><Trash2 size={17}/></button>}
      </div>}
      {!sample && (preview ? <span className="favorite-button" aria-hidden="true"><Heart size={19} fill="currentColor" /></span>
        : <button className={`favorite-button ${saved ? "is-saved" : ""}`} type="button" aria-label={favoriteRemoval ? "Favoritlərdən sil" : saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"} disabled={busy} aria-busy={busy} aria-pressed={saved} onClick={event => void (favoriteRemoval ? remove() : toggle(event))}><Heart size={19} fill="currentColor" /></button>)}
    </div>
    <div className="listing-info">
      <p className="listing-price">{listing.price}{listing.oldPrice && <s className="listing-old-price">{listing.oldPrice}</s>}</p>
      {(cardTitle || listing.business) && <div className={`listing-title${listing.business ? " listing-title--business" : ""}`}>
        {listing.business && <div className="listing-business-prefix">
          <Link className="listing-business" href={`/ownerships/${listing.business.id}`} prefetch={false} target="_blank" rel="noopener noreferrer" title={listing.business.name}>
            {listing.business.featured && <img src="/img/featured-business-badge.svg" alt="Seçilmiş biznes" width="14" height="14" />}
            <span>{listing.business.name}</span>
          </Link>{cardTitle && <span className="listing-title-separator" aria-hidden="true">·</span>}
        </div>}
        {cardTitle && (preview ? <span className="listing-title-link">{cardTitle}</span>
          : <Link className="listing-title-link" href={href} prefetch={false} target="_blank" rel="noopener noreferrer" onClick={openListing}>{cardTitle}</Link>)}
      </div>}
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
        {levelMarker && <span className="listing-markers"><ListingLevelIcon level={levelMarker} /></span>}
      </div>
    </div>
    {boxed && <div className="listing-premium-label">Premium</div>}
  </article>;
}
