"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import {
  Pencil,
  Trash2,
  ArrowUpRight,
  Check,
  CreditCard,
  MapPin,
  Percent,
  Plus,
  ChevronLeft,
  ChevronRight,
  Truck,
} from "lucide-react";
import { useFavorite } from "@/features/favorites/favorites-store";
import type { Ownership } from "@/features/ownerships/api";
import { BusinessHoursStatus } from "@/features/ownerships/business-hours";
import { BusinessPackageIcon } from "@/features/ownerships/business-package-icon";
import { findBusinessPackageLook, type BusinessPackageTier } from "@/features/ownerships/business-plans";
import diamondStyles from "./business-premium-diamond.module.css";

/** Pause between two automatic carousel steps */
const AUTO_SCROLL_MS = 4000;
const packageLabels: Record<BusinessPackageTier, string> = { start: "Start", business: "Business", premium: "Premium" };

function activeBusinessTier(business: Ownership) {
  if (business.package?.status !== "active") return undefined;
  return findBusinessPackageLook(business.package.title)?.tier;
}

export function BusinessCard({ business, onEdit, onDelete, premiumLayout = false, premiumPreview = false }: {
  business: Ownership;
  onEdit?: () => void;
  onDelete?: () => void;
  premiumLayout?: boolean;
  premiumPreview?: boolean;
}) {
  const coverImage =
    business.cover_image_full ||
    business.cover_image ||
    business.main_image_full ||
    business.main_image ||
    business.images_full?.[0] ||
    business.images?.[0];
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
  const href = `/ownerships/${business.id}`;
  const packageBadgeId = useId();
  const packageTier = activeBusinessTier(business);
  const showPremiumMark = premiumLayout && (packageTier === "premium" || premiumPreview);
  const premiumLabel = premiumPreview ? "Biznes Premium nişanı — nümunə" : "Biznes Premium";
  const { saved, busy, toggle } = useFavorite("ownerships", business.id, { title: business.title, image: avatarImage || coverImage, href });
  const external = true;
  function openBusiness(event: MouseEvent<HTMLAnchorElement>) {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.currentTarget.target = window.matchMedia("(max-width: 640px)").matches ? "_self" : "_blank";
    }
  }

  function openCard(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element) || event.target.closest("a, button")) return;
    if (window.getSelection()?.type === "Range") return;
    coverRef.current?.click();
  }

  const linkProps = {
    href,
    target: external ? "_blank" : undefined,
    rel: external ? "noopener noreferrer" : undefined,
    onClick: openBusiness,
  };
  const city = business.address?.split(",")[0]?.trim();
  const category = business.category?.title?.trim() || "";
  const activeListingCount = business.products_count ?? 0;
  const hasActiveListings = Number.isSafeInteger(activeListingCount) && activeListingCount > 0;
  const followedLabel = premiumLayout ? "İzlənilir" : "İzlənir";
  const PaymentIcon = premiumLayout ? Percent : CreditCard;
  const paymentLabel = premiumLayout ? "Kredit barədə məlumat göstərilməyib" : "Ödəniş üsulları";
  const title = (
    <div className="bcard-title">
      <h3><Link {...linkProps} title={business.title}>{business.title}</Link></h3>
    </div>
  );
  const followButton = (
    <button
      type="button"
      className="bcard-follow"
      aria-pressed={saved}
      disabled={busy}
      onClick={event => void toggle(event)}
    >
      {saved ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
      {saved ? followedLabel : "İzlə"}
    </button>
  );

  return (
    <article id={premiumPreview ? "premium-biznes-numune" : undefined}
      className={`business-card bcard${premiumLayout ? " bcard-featured" : ""}`}
      onClick={premiumLayout ? openCard : undefined}>
      {(onEdit || onDelete) && <div className="business-owner-actions">
        {onEdit && <button type="button" onClick={onEdit} aria-label={`${business.title} — redaktə et`}><Pencil size={17}/></button>}
        {onDelete && <button type="button" onClick={onDelete} aria-label={`${business.title} — sil`}><Trash2 size={17}/></button>}
      </div>}
      <Link {...linkProps} ref={coverRef} className="bcard-cover" aria-label={`${business.title} biznes profilinə bax`}
        aria-describedby={(premiumLayout ? showPremiumMark : packageTier) ? packageBadgeId : undefined}>
        {coverImage ? (
          <img src={coverImage} alt="" loading="lazy" />
        ) : (
          <span className="bcard-cover-placeholder" aria-hidden="true" />
        )}
        {!premiumLayout && packageTier && (
          <span id={packageBadgeId} className="bcard-package">
            <BusinessPackageIcon tier={packageTier} size={14} />
            {packageLabels[packageTier]}
          </span>
        )}
      </Link>
      <div className="bcard-head">
        <div className="bcard-avatar-wrap">
          <Link {...linkProps} className="bcard-avatar" aria-hidden="true" tabIndex={-1}>
            {avatarImage ? (
              <img key={avatarImage} ref={avatarRef} src={avatarImage} alt="" loading="lazy"
                onError={() => setFailedAvatarUrls(failed => failed.includes(avatarImage) ? failed : [...failed, avatarImage])} />
            ) : <span>{business.title.slice(0, 1)}</span>}
          </Link>
          {premiumLayout && (
            <img className="bcard-selected-badge" src="/img/featured-business-badge.svg" alt="Seçilmiş biznes" width="20" height="20" />
          )}
        </div>
        {showPremiumMark && (
          <span id={packageBadgeId} className="bcard-premium-mark" title={premiumLabel}>
            <span className={diamondStyles.diamond} aria-hidden="true">
              <span className={diamondStyles.turn}>
                <span className={diamondStyles.stone}><span className={diamondStyles.facets} /></span>
              </span>
            </span>
            <span className="sr-only">{premiumLabel}</span>
          </span>
        )}
        {!premiumLayout && title}
      </div>
      <div className="bcard-meta">
        {premiumLayout && title}
        <p className="bcard-details">
          {category && <span className="bcard-category" title={category}>{category}</span>}
          {premiumLayout && category && hasActiveListings && <span aria-hidden="true">·</span>}
          {hasActiveListings && <span className="bcard-listing-count">{activeListingCount} elan</span>}
        </p>
        {city && (
          <span className="bcard-city" title={business.address ?? undefined}>
            <MapPin size={14} aria-hidden="true" />
            {city}
          </span>
        )}
      </div>
      <div className="bcard-features" aria-label="Biznes məlumatları">
        <span className="bcard-feature-address" title={business.address || "Ünvan"} aria-label={business.address || "Ünvan"}>
          <MapPin size={17} aria-hidden="true" />
        </span>
        <span className="bcard-feature-delivery" title="Çatdırılma" aria-label="Çatdırılma">
          <Truck size={17} aria-hidden="true" />
        </span>
        <span className="bcard-feature-payment" title={paymentLabel} aria-label={paymentLabel}>
          <PaymentIcon size={17} aria-hidden="true" />
        </span>
        {premiumLayout ? <BusinessHoursStatus workDays={business.work_days} names={business.work_day_names} /> : (
          <span className="bcard-hours-status" title="İş saatı göstərilməyib" aria-label="İş saatı göstərilməyib">
            <i aria-hidden="true" />
          </span>
        )}
      </div>
      {followButton}
    </article>
  );
}

export function PremiumBusinessesCarousel({
  businesses,
}: {
  businesses: Ownership[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const premiumPreviewId = process.env.NODE_ENV === "development"
    && !businesses.some(business => activeBusinessTier(business) === "premium")
    ? (businesses[1] ?? businesses[0])?.id
    : undefined;

  const pausedRef = useRef(false);

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * Math.max(track.clientWidth * 0.85, 260),
      behavior: "smooth",
    });
  };

  /* Auto-scroll one card at a time; back to the start at the end; paused on hover / focus / touch */
  useEffect(() => {
    const track = trackRef.current;
    if (!track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (pausedRef.current || document.hidden || track.scrollWidth <= track.clientWidth + 1) return;
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) {
        track.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const card = track.querySelector<HTMLElement>(".business-card");
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({ left: (card?.offsetWidth ?? 260) + gap, behavior: "smooth" });
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(timer);
  }, []);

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
  const pause = () => { pausedRef.current = true; };
  const resume = () => { pausedRef.current = false; };

  return (
    <section className="business-section" aria-labelledby="premium-businesses-title">
      <div className="section-heading">
        <h2 id="premium-businesses-title">Seçilmiş bizneslər</h2>
        <Link href="/ownerships">
          Hamısı <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div
        className="business-carousel"
        onMouseEnter={pause}
        onMouseLeave={resume}
        onFocusCapture={pause}
        onBlurCapture={resume}
        onTouchStart={pause}
        onTouchEnd={resume}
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
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} premiumLayout premiumPreview={business.id === premiumPreviewId} />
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
