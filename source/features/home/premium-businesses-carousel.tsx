"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import {
  Pencil,
  Trash2,
  ArrowRight,
  Check,
  CreditCard,
  MapPin,
  Plus,
  Star,
  ChevronLeft,
  ChevronRight,
  Truck,
} from "lucide-react";
import { useFavorite } from "@/features/favorites/favorites-store";
import type { Ownership } from "@/features/ownerships/api";

/** Pause between two automatic carousel steps */
const AUTO_SCROLL_MS = 4000;
const crownAngles = Array.from({ length: 12 }, (_, index) => index * 30);
const crownDetails: Partial<Record<number, { point?: "front" | "side" | "back"; gem?: string }>> = {
  0: { point: "front", gem: "#009d77" },
  30: { gem: "#b13e9f" },
  60: { point: "side" },
  90: { gem: "#069b99" },
  150: { point: "back" },
  180: { gem: "#c78424" },
  210: { point: "back" },
  270: { gem: "#069b99" },
  300: { point: "side" },
  330: { gem: "#b13e9f" },
};

export function BusinessCard({ business, onEdit, onDelete, premiumLayout = false }: {
  business: Ownership;
  onEdit?: () => void;
  onDelete?: () => void;
  premiumLayout?: boolean;
}) {
  const coverImage =
    business.cover_image_full ||
    business.cover_image ||
    business.main_image_full ||
    business.main_image ||
    business.images_full?.[0] ||
    business.images?.[0];
  const avatarImage =
    business.images?.[0] ||
    business.images_full?.[0] ||
    business.main_image ||
    business.main_image_full;
  const href = `/ownerships/${business.id}`;
  const { saved, busy, toggle } = useFavorite("ownerships", business.id, { title: business.title, image: avatarImage || coverImage, href });
  const external = true;
  function openBusiness(event: MouseEvent<HTMLAnchorElement>) {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.currentTarget.target = window.matchMedia("(max-width: 640px)").matches ? "_self" : "_blank";
    }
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
      {saved ? "İzlənir" : "İzlə"}
    </button>
  );

  return (
    <article className={`business-card bcard${premiumLayout ? " bcard-featured" : ""}`}>
      {(onEdit || onDelete) && <div className="business-owner-actions">
        {onEdit && <button type="button" onClick={onEdit} aria-label={`${business.title} — redaktə et`}><Pencil size={17}/></button>}
        {onDelete && <button type="button" onClick={onDelete} aria-label={`${business.title} — sil`}><Trash2 size={17}/></button>}
      </div>}
      <Link {...linkProps} className="bcard-cover" aria-label={`${business.title} biznes profilinə bax`}>
        {coverImage ? (
          <img src={coverImage} alt="" loading="lazy" />
        ) : (
          <span className="bcard-cover-placeholder" aria-hidden="true" />
        )}
        <span className="bcard-premium">
          <Star size={12} fill="currentColor" aria-hidden="true" />
          Premium
        </span>
      </Link>
      <div className="bcard-head">
        <Link {...linkProps} className="bcard-avatar" aria-hidden="true" tabIndex={-1}>
          {avatarImage ? <img src={avatarImage} alt="" loading="lazy" /> : <span>{business.title.slice(0, 1)}</span>}
        </Link>
        {premiumLayout ? followButton : title}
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
        <span title={business.address || "Ünvan"} aria-label={business.address || "Ünvan"}>
          <MapPin size={17} aria-hidden="true" />
        </span>
        <span title="Çatdırılma" aria-label="Çatdırılma">
          <Truck size={17} aria-hidden="true" />
        </span>
        <span title="Ödəniş üsulları" aria-label="Ödəniş üsulları">
          <CreditCard size={17} aria-hidden="true" />
        </span>
        <span className="bcard-hours-status" title="İş saatı göstərilməyib" aria-label="İş saatı göstərilməyib">
          <i aria-hidden="true" />
        </span>
      </div>
      {!premiumLayout && followButton}
    </article>
  );
}

export function PremiumBusinessesCarousel({
  businesses,
}: {
  businesses: Ownership[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const crownRef = useRef<HTMLSpanElement>(null);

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
  const pause = () => { pausedRef.current = true; };
  const resume = () => { pausedRef.current = false; };

  useEffect(() => {
    const crown = crownRef.current;
    if (!crown) return;
    const observer = new IntersectionObserver(([entry]) => {
      crown.toggleAttribute("data-visible", entry.isIntersecting);
    });
    observer.observe(crown);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="business-section" aria-labelledby="premium-businesses-title">
      <div className="section-heading">
        <h2 id="premium-businesses-title">
          <span ref={crownRef} className="business-heading-crown" aria-hidden="true">
            <span className="business-crown-model">
              {crownAngles.map(angle => {
                const { point, gem } = crownDetails[angle] ?? {};
                return (
                  <span key={angle} className="business-crown-face" style={{ "--crown-angle": `${angle}deg`, "--crown-gem": gem } as CSSProperties}>
                    {point && <span className="business-crown-point" data-point={point} />}
                    {gem && <span className="business-crown-jewel" />}
                  </span>
                );
              })}
            </span>
          </span>
          Seçilmiş bizneslər
        </h2>
        <Link href="/ownerships">
          Hamısını göstər <ArrowRight size={20} aria-hidden="true" />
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
            <BusinessCard key={business.id} business={business} premiumLayout />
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
