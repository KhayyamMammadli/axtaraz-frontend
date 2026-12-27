"use client";

import { publishedAreas } from "@/features/ownerships/business-areas";
import { areaTitle } from "@/features/ownerships/sector-selection";
import { businessCardIcons, businessCards, isAcademy, type LocalPreview } from "@/features/ownerships/business-cards";
import { AcademyCardCover } from "@/app/ownerships/aveo-academy/cover";
import { BirlikCardCover, BirlikLogo } from "@/app/ownerships/birlik/cover";
import { formatBusinessAddress, isBirlik, publicBusinessLocation } from "@/features/ownerships/business-contact";
import { FeaturedBadge } from "@/features/ownerships/featured-badge";

import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
  Pencil,
  Trash2,
  Check,
  CreditCard,
  MapPin,
  Percent,
  Plus,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Truck,
} from "lucide-react";
import { useBusinessFollow } from "@/features/ownerships/use-business-follow";
import type { Ownership } from "@/features/ownerships/api";
import { businessListingCount } from "@/features/ownerships/business-listing-count";
import { BusinessHours, BusinessHoursStatus } from "@/features/ownerships/business-hours";
import { BusinessPackageIcon } from "@/features/ownerships/business-package-icon";
import type { BusinessPackageTier } from "@/features/ownerships/business-plans";
import { activeBusinessTier, isFeaturedBusiness } from "@/features/ownerships/featured-business";
import diamondStyles from "./business-premium-diamond.module.css";

/** Pause between two automatic carousel steps */
const AUTO_SCROLL_MS = 4000;
const packageLabels: Record<BusinessPackageTier, string> = { start: "Start", business: "Business", premium: "Premium" };

export function BusinessCard({ business, preview, onEdit, onDelete, showcase = false, premiumPreview = false, priority = false }: {
  business: Ownership;
  preview?: LocalPreview;
  onEdit?: () => void;
  onDelete?: () => void;
  showcase?: boolean;
  premiumPreview?: boolean;
  /** The card is in the first screen (first cards of the home carousel): its cover loads at once */
  priority?: boolean;
}) {
  const birlik = preview?.profile === "birlik" || isBirlik(business);
  // A card cover is small (about 243x162): the min/ size of the storage, the full one only when there is no other
  const coverImage =
    business.cover_image ||
    business.cover_image_full ||
    business.main_image ||
    business.main_image_full ||
    business.images?.[0] ||
    business.images_full?.[0];
  const [failedAvatarUrls, setFailedAvatarUrls] = useState<string[]>([]);
  const avatarRef = useRef<HTMLImageElement>(null);
  const coverRef = useRef<HTMLAnchorElement>(null);
  const avatarImage = [
    business.images?.[0],
    business.images_full?.[0],
    business.main_image,
    business.main_image_full,
  ].find((url): url is string => Boolean(url && !failedAvatarUrls.includes(url)));
  useEffect(() => {
    const image = avatarRef.current;
    // A cached or failed image may finish before React attaches the error handler.
    if (avatarImage && image?.complete && !image.naturalWidth) {
      setFailedAvatarUrls(failed => failed.includes(avatarImage) ? failed : [...failed, avatarImage]);
    }
  }, [avatarImage]);
  const [details, setDetails] = useState(false);
  const detailId = useId();
  const packageBadgeId = useId();
  const packageTier = activeBusinessTier(business);
  const showPremiumMark = showcase && (packageTier === "premium" || premiumPreview);
  const premiumLabel = premiumPreview ? "Biznes Premium nişanı — nümunə" : "Biznes Premium";
  const { saved, busy, toggle, href } = useBusinessFollow(business, avatarImage || coverImage, preview?.profile);

  // Home page cards (showcase) have no info panel: a click anywhere but "İzlə" opens the business
  const infoToggle = !preview && !showcase;

  function openCard(event: MouseEvent<HTMLElement>) {
    if (infoToggle && event.target instanceof Element && event.target.closest("[data-card-info]")) {
      setDetails(value => !value);
      return;
    }
    if (!(event.target instanceof Element) || event.target.closest("a, button, .bcard-info")) return;
    if (window.getSelection()?.type === "Range") return;
    coverRef.current?.click();
  }

  const address = formatBusinessAddress(publicBusinessLocation(business).address) || business.city?.title?.trim();
  const primary = publishedAreas(business)[0];
  const category = primary ? areaTitle(primary) : business.category?.title?.trim() ?? "";
  const activeListingCount = businessListingCount(business, preview?.profile);
  const hasActiveListings = Number.isSafeInteger(activeListingCount) && activeListingCount > 0;
  const icons = businessCardIcons(business.id, preview?.profile, business.subdomain);
  const PaymentIcon = showcase ? Percent : CreditCard;
  const deliveryLabel = business.delivery_available == null ? "Çatdırılma göstərilməyib" : business.delivery_available ? "Çatdırılma var" : "Çatdırılma yoxdur";
  const paymentLabel = !showcase ? "Ödəniş üsulları" : business.credit_available == null ? "Kredit barədə məlumat göstərilməyib" : business.credit_available ? "Kredit var" : "Kredit yoxdur";
  const title = (
    <div className="bcard-title">
      <h3 title={business.title}>{business.title}</h3>
    </div>
  );
  const followButton = (
    <button
      type="button"
      className="bcard-follow"
      title={saved ? "İzləməni dayandır" : "Biznesi izlə"}
      aria-pressed={saved}
      disabled={busy}
      onClick={event => void toggle(event)}
    >
      {saved ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
      {saved ? "İzlənir" : "İzlə"}
    </button>
  );

  return (
    <article data-local-profile={preview ? href : undefined} id={premiumPreview ? "premium-biznes-numune" : undefined}
      className={`business-card bcard${showcase ? " bcard-featured" : ""}`}
      onClick={openCard}
      onKeyDown={event => {
        if (event.key === "Escape") setDetails(false);
        if (infoToggle && event.target instanceof HTMLElement && event.target.matches("[data-card-info]") && ["Enter", " "].includes(event.key)) {
          event.preventDefault();
          setDetails(value => !value);
        }
      }}>
      {(onEdit || onDelete) && <div className="business-owner-actions">
        {onEdit && <button type="button" onClick={onEdit} aria-label={`${business.title} — redaktə et`}><Pencil size={17}/></button>}
        {onDelete && <button type="button" onClick={onDelete} aria-label={`${business.title} — sil`}><Trash2 size={17}/></button>}
      </div>}
      <Link prefetch={false} href={href} ref={coverRef} className="bcard-cover" aria-label={`${business.title} biznes profilinə bax`}
        aria-describedby={(showcase ? showPremiumMark : packageTier) ? packageBadgeId : undefined}>
        {birlik ? <BirlikCardCover priority={priority}/> : isAcademy(business) ? (
          <AcademyCardCover priority={priority}/>
        ) : coverImage ? (
          <img src={coverImage} alt="" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" />
        ) : (
          <span className="bcard-cover-placeholder" aria-hidden="true" />
        )}
        {!showcase && packageTier && (
          <span id={packageBadgeId} className="bcard-package">
            <BusinessPackageIcon tier={packageTier} size={14} />
            {packageLabels[packageTier]}
          </span>
        )}
      </Link>
      <div className="bcard-head">
        <div className="bcard-avatar-wrap">
          <span className="bcard-avatar" aria-hidden="true">
            {birlik ? <BirlikLogo/> : avatarImage ? (
              <img key={avatarImage} ref={avatarRef} src={avatarImage} alt="" width={68} height={68} loading="lazy"
                onError={() => setFailedAvatarUrls(failed => failed.includes(avatarImage) ? failed : [...failed, avatarImage])} />
            ) : <span>{business.title.slice(0, 1)}</span>}
          </span>
          {showcase && (preview || isFeaturedBusiness(business)) && (
            <FeaturedBadge/>
          )}
        </div>
        {showPremiumMark && (
          <Link prefetch={false} href={href} id={packageBadgeId} className="bcard-premium-mark" title={premiumLabel} aria-label={business.title + " · " + premiumLabel}>
            <span className={diamondStyles.diamond} aria-hidden="true">
              <span className={diamondStyles.turn}>
                <span className={diamondStyles.stone}><span className={diamondStyles.facets} /></span>
              </span>
            </span>
            <span className="sr-only">{premiumLabel}</span>
          </Link>
        )}
        {!showcase && title}
      </div>
      <div className="bcard-meta">
        {showcase && title}
        <p className="bcard-details">
          {category && <span className="bcard-category" title={category}>{category}</span>}
          {showcase && category && hasActiveListings && <span aria-hidden="true">·</span>}
          {hasActiveListings && <span className="bcard-listing-count">{activeListingCount} elan</span>}
        </p>
      </div>
      <div className="bcard-features" {...(!infoToggle ? (preview ? { "aria-hidden": true } : {}) : {
        "data-card-info": "", role: "button", tabIndex: 0, "aria-expanded": details, "aria-controls": detailId,
        "aria-label": "Ünvan, iş qrafiki və paket",
      })}>
        <span className="bcard-feature-address" role={address ? "img" : undefined}
          aria-label={address || undefined} aria-hidden={address ? undefined : true}>
          <MapPin size={17} aria-hidden="true" />
          {address && !details && <span className="bcard-address-tooltip" aria-hidden="true">{address}</span>}
        </span>
        {icons.delivery && <span className="bcard-feature-delivery" title={deliveryLabel} aria-label={deliveryLabel}>
          <Truck size={17} aria-hidden="true" />
        </span>}
        {icons.payment && <span className="bcard-feature-payment" title={paymentLabel} aria-label={paymentLabel}>
          <PaymentIcon size={17} aria-hidden="true" />
        </span>}
        {showcase ? <BusinessHoursStatus business={business} /> : (
          <span className="bcard-hours-status" title="İş saatı göstərilməyib" aria-label="İş saatı göstərilməyib">
            <i aria-hidden="true" />
          </span>
        )}
      </div>
      {infoToggle && <div id={detailId} className="bcard-info" hidden={!details}>
        {details && <>
          <p>{address || "Ünvan göstərilməyib"}</p>
          <BusinessHours business={business} />
          {!business.work_schedule && !business.work_days?.length && !business.work_day_names?.length && <p>İş qrafiki göstərilməyib</p>}
          {packageTier && <p>{packageLabels[packageTier]} paketi{packageTier === "premium" && " · Seçilmişlərə daxildir"}</p>}
        </>}
      </div>}
      {followButton}
    </article>
  );
}

export function PremiumBusinessesCarousel({
  businesses: published,
  previews,
}: {
  businesses: Ownership[];
  previews: LocalPreview[];
}) {
  const businesses = useMemo(() => businessCards(published, previews), [published, previews]);
  const trackRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(0);
  const touching = useRef(false);
  const resumeAfter = useRef(0);
  const premiumPreviewId = process.env.NODE_ENV === "development"
    && !businesses.some(({ business }) => activeBusinessTier(business) === "premium")
    ? (businesses[1] ?? businesses[0])?.business.id
    : undefined;

  const scroll = useCallback((direction: -1 | 1, automatic = false) => {
    const track = trackRef.current;
    const first = track?.children[0];
    const second = track?.children[1];
    if (!track || !first || !second) return;

    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const max = track.scrollWidth - track.clientWidth;
    if (step <= 0 || max <= 1) return;

    const position = Math.min(max, Math.max(0, track.scrollLeft));
    const room = direction === 1 ? max - position : position;
    if (room <= 2) {
      const offscreen = direction === 1 ? position : max - position;
      const count = Math.floor((offscreen + 1) / step);
      if (!count) return;

      // Move only offscreen cards and keep the same visible card in the same place before the next step.
      const offset = direction * count;
      const snap = track.style.scrollSnapType;
      track.style.scrollSnapType = "none";
      flushSync(() => setStart(current => (current + offset + businesses.length) % businesses.length));
      track.scrollTo({ left: position - offset * step, behavior: "instant" });
      track.style.scrollSnapType = snap;
    }

    track.scrollBy({
      left: direction * (automatic ? step : Math.max(track.clientWidth * 0.85, 260)),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [businesses.length]);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = window.matchMedia("(hover: hover)");
    const timer = window.setInterval(() => {
      const carousel = carouselRef.current;
      if (!carousel || reducedMotion.matches || document.hidden || touching.current || performance.now() < resumeAfter.current) return;
      if (carousel.matches(":focus-within") || (canHover.matches && carousel.matches(":hover"))) return;
      scroll(1, true);
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(timer);
  }, [scroll]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !window.matchMedia("(hover: none) and (prefers-reduced-motion: no-preference)").matches) return;

    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < 0.65) continue;
        target.setAttribute("data-feature-icons-visible", "");
        observer.unobserve(target);
      }
    }, { threshold: 0.65 });

    track.querySelectorAll(".bcard-featured:not([data-feature-icons-visible])").forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [businesses]);
  const deferAutoplay = () => { resumeAfter.current = performance.now() + AUTO_SCROLL_MS; };
  const endTouch = () => {
    touching.current = false;
    deferAutoplay();
  };
  const startIndex = start % Math.max(1, businesses.length);
  const orderedBusinesses = [...businesses.slice(startIndex), ...businesses.slice(0, startIndex)];

  return (
    <section className="business-section" aria-labelledby="premium-businesses-title">
      <div className="section-heading">
        <h2 id="premium-businesses-title">Seçilmiş bizneslər</h2>
        <Link prefetch={false} href="/ownerships">Bütün bizneslər <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </div>
      <div
        className="business-carousel"
        ref={carouselRef}
        onTouchStart={() => { touching.current = true; }}
        onTouchEnd={endTouch}
        onTouchCancel={endTouch}
        onWheel={deferAutoplay}
      >
        <button
          type="button"
          aria-label="Əvvəlki seçilmiş bizneslər"
          onClick={() => scroll(-1)}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div
          className="business-grid"
          ref={trackRef}
          role="region"
          aria-label="Seçilmiş bizneslər"
          aria-roledescription="karusel"
        >
          {orderedBusinesses.map(({ business, preview }, index) => (
            <BusinessCard key={preview?.profile ?? business.id} business={business} showcase preview={preview}
              premiumPreview={business.id === premiumPreviewId} priority={index < 4} />
          ))}
        </div>
        <button
          type="button"
          aria-label="Növbəti seçilmiş bizneslər"
          onClick={() => scroll(1)}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
