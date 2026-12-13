"use client";

import { useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { Heart, MapPin, Pencil, Play, Rocket, Store, Trash2 } from "lucide-react";
import type { Listing, ListingVideo } from "./data";
import "./listing-video.css";
import { AD_TYPE_CONFIG, parseAdType } from "./ad-types";
import { useFavorite } from "@/features/favorites/favorites-store";

/** One marker per ad, by its level: premium (crown), vip (gem), urgent (bolt); simple ads have none */
const LEVEL_MARKERS: Record<string, { label: string; icon: string }> = {
  premium: { label: "Premium", icon: "" },
  vip: { label: "VIP", icon: "" },
  urgent: { label: "Təcili", icon: "" },
};

/** The premium crown: gold body with a light sweep, three dark orange tip dots that light up left to right, the whole icon turning 360° */
export function PremiumCrown() {
  const id = useId();
  return <svg viewBox="0 0 24 20" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0a8"/><stop offset=".45" stopColor="#ffc533"/><stop offset="1" stopColor="#ff9a1a"/></linearGradient>
      <clipPath id={`${id}c`}><path d="M3.2 7.6 8 11.2l4-5.6 4 5.6 4.8-3.6L19 16H5Z"/><rect x="5" y="17.2" width="14" height="2.2" rx="1.1"/></clipPath>
    </defs>
    <g fill={`url(#${id}g)`} stroke={`url(#${id}g)`} strokeWidth="1" strokeLinejoin="round"><path d="M3.2 7.6 8 11.2l4-5.6 4 5.6 4.8-3.6L19 16H5Z"/></g>
    <rect x="5" y="17.2" width="14" height="2.2" rx="1.1" fill={`url(#${id}g)`}/>
    <g clipPath={`url(#${id}c)`}><polygon className="crown-shine" points="0,3 4,3 0,20 -4,20" fill="#fff" opacity=".85"/></g>
    <circle className="crown-dot" cx="2.6" cy="5.2" r="2.1"/>
    <circle className="crown-dot crown-dot--2" cx="12" cy="2.6" r="2.1"/>
    <circle className="crown-dot crown-dot--3" cx="21.4" cy="5.2" r="2.1"/>
  </svg>;
}

type ListingCardProps = { listing: Listing; badges?: string[]; favoriteRemoval?: boolean; premiumBox?: boolean; onEdit?: () => void; onDelete?: () => void; onPromote?: () => void };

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

export function ListingCard({ listing, badges = AD_TYPE_CONFIG[parseAdType(listing.adType)].badge ? [AD_TYPE_CONFIG[parseAdType(listing.adType)].badge!] : [], favoriteRemoval = false, premiumBox = true, onEdit, onDelete, onPromote }: ListingCardProps) {
  const href = `/ad/${listing.slug}`;
  const { saved, busy, toggle, remove } = useFavorite("products", Number(listing.id), { title: listing.title, image: listing.image || listing.images?.[0], href });
  const levelMarker = LEVEL_MARKERS[listing.level || ""];
  /** Hover gallery: moving the mouse left-right over the photo shows the ad's first 5 images */
  const photos = Array.from(new Set([listing.image, ...(listing.images || [])].filter(Boolean))).slice(0, 5);
  const [photoIndex, setPhotoIndex] = useState(0);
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
  return <article className={boxed ? "listing-card listing-card--premium" : listing.level === "vip" ? "listing-card listing-card--vip" : "listing-card"}>
    <div className="listing-photo" onPointerMove={playing ? undefined : pickPhoto} onPointerLeave={() => setPhotoIndex(0)}>
      <Link href={href} prefetch={false} target="_blank" rel="noopener noreferrer" onClick={openListing} aria-label={listing.title}><img src={photos[photoIndex] || listing.image} alt={listing.title} loading="lazy" /></Link>
      {playing && listing.video && <AutoplayPreview video={listing.video} />}
      {listing.video && <span className="listing-video-badge"><Play size={11} aria-hidden="true" />Video</span>}
      {photos.length > 1 && !playing &&<div className="listing-photo-dots" aria-hidden="true">{photos.map((photo, index) => <span key={photo} className={index === photoIndex ? "is-active" : ""} />)}</div>}
      {badges.length > 0 && <div className="listing-badges">{badges.map((badge) => <span key={badge}>{(badge === "İTKİN" || badge === "AXTARILIR") && <i className="listing-badge-icon" aria-hidden="true">{badge === "İTKİN" ? "\uf06a" : "\uf002"}</i>}{badge}</span>)}</div>}
      {(onEdit || onDelete || onPromote) && <div className="listing-owner-actions">
        {onPromote && <button type="button" onClick={onPromote} aria-label="Elanı irəli çək (VIP, Premium, Təcili)" title="İrəli çək"><Rocket size={17}/></button>}
        {onEdit && <button type="button" onClick={onEdit} aria-label="Elanı redaktə et"><Pencil size={17}/></button>}
        {onDelete && <button type="button" onClick={onDelete} aria-label="Elanı sil"><Trash2 size={17}/></button>}
      </div>}
      <button className={`favorite-button ${saved ? "is-saved" : ""}`} type="button" aria-label={favoriteRemoval ? "Favoritlərdən sil" : saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"} disabled={busy} aria-busy={busy} aria-pressed={saved} onClick={event => void (favoriteRemoval ? remove() : toggle(event))}><Heart size={19} fill="currentColor" /></button>
    </div>
    <div className="listing-info">
      <p className="listing-price">{listing.price}{listing.oldPrice && <s className="listing-old-price">{listing.oldPrice}</s>}</p><Link className="listing-title" href={href} prefetch={false} target="_blank" rel="noopener noreferrer" onClick={openListing}>{listing.title}</Link>
      {listing.business && <Link className="listing-business" href={`/ownerships/${listing.business.id}`} prefetch={false} target="_blank" rel="noopener noreferrer" title={listing.business.name}><Store size={13} aria-hidden="true" /><span>{listing.business.name}</span></Link>}
      <div className="listing-meta">{listing.location && <><span><MapPin size={14} />{listing.location}</span><i /></>}<span>{listing.age}</span>{levelMarker && <span className="listing-markers" aria-label={levelMarker.label}>{listing.level === "premium" ? <span className="listing-service-icon listing-crown" role="img" aria-label={levelMarker.label}><PremiumCrown /></span> : <span className={`listing-service-icon listing-service-icon--${listing.level}`} role="img" aria-label={levelMarker.label}>{levelMarker.icon}</span>}</span>}</div>
    </div>
    {boxed && <div className="listing-premium-label">Premium</div>}
  </article>;
}
