"use client";
import { Megaphone } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Banner } from "./types";
import { trackBannerClick, trackBannerView } from "./track";
import styles from "./banners.module.css";

type Variant = "wide" | "side" | "inner";
const LISTING_PROMO_BANNER_ID = 4;

/**
 * One banner of the panel: only an image, a card (title + text + button + image) or an iframe.
 * A view is counted once per shown banner, when at least half of it is on the screen; a click when it is followed
 * (not for an iframe: what happens inside a frame of another site cannot be seen).
 */
export function BannerView({ banner, variant = "wide" }: { banner: Banner; variant?: Variant }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        trackBannerView(banner.id);
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [banner.id]);

  return <div ref={ref} className={`${styles.banner} ${styles[variant]}`} data-banner={banner.id}>
    {banner.viewType === "iframe" ? <BannerFrame banner={banner} variant={variant}/>
      : banner.viewType === "card" ? <BannerCard banner={banner}/>
      : <BannerLink banner={banner} className={styles.imageLink}><img src={banner.image} alt={banner.title || "Reklam"} loading="lazy"/></BannerLink>}
  </div>;
}

/** External links open in a new tab, pages of the site in the same one */
function BannerLink({ banner, className, children }: { banner: Banner; className?: string; children: ReactNode }) {
  if (!banner.link) return <div className={className}>{children}</div>;
  const external = !banner.link.startsWith("/");
  return <a className={className} href={banner.link} onClick={() => trackBannerClick(banner.id)}
    {...(external ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {})}>{children}</a>;
}

/** The card uses the look of the home "place an announcement" banner (globals.css .infinity-promo-banner) */
function BannerCard({ banner }: { banner: Banner }) {
  if (banner.id === LISTING_PROMO_BANNER_ID) {
    return <section className={`${styles.card} ${styles.listingPromo}`}>
      <div className={styles.listingPromoCopy}>
        <span className={styles.listingPromoIcon} aria-hidden="true"><Megaphone size={15} /></span>
        <h2>Elanını reklam et</h2>
        <p>VIP, Premium və Təcili xidmətləri ilə elanını önə çıxar.</p>
      </div>
      <BannerLink banner={{ ...banner, link: "/account/listings?promote=1" }} className={styles.listingPromoAction}>Elan seç</BannerLink>
    </section>;
  }

  const style: CSSProperties | undefined = banner.bgColor ? {
    backgroundColor: banner.bgColor,
    backgroundImage: "repeating-linear-gradient(125deg,rgba(255,255,255,.5) 0,rgba(255,255,255,.5) 11px,rgba(255,255,255,0) 11px,rgba(255,255,255,0) 19px)",
  } : undefined;
  return <section className={`infinity-promo-banner ${styles.card}`} style={style}>
    <div className="infinity-promo-banner__content">
      <h2>{banner.title}</h2>
      {banner.text && <p>{banner.text}</p>}
      {banner.buttonText && <BannerLink banner={banner} className="infinity-promo-banner__button">{banner.buttonText}</BannerLink>}
    </div>
    {banner.image && <div className="infinity-promo-banner__visual">
      <img className="infinity-promo-banner__image" src={banner.image} alt="" loading="lazy"/>
    </div>}
  </section>;
}

/**
 * The address in a sandboxed frame: it can run its own scripts and open its links in a new tab, but cannot
 * navigate or read this page. An address of the site itself is never framed (the sandbox would not isolate it).
 */
function BannerFrame({ banner, variant }: { banner: Banner; variant: Variant }) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    try {
      setAllowed(new URL(banner.iframeUrl || "").hostname !== window.location.hostname);
    } catch {
      setAllowed(false);
    }
  }, [banner.iframeUrl]);
  if (!allowed) return null;
  return <iframe className={styles.frame} src={banner.iframeUrl} title="Reklam" loading="lazy"
    height={banner.iframeHeight || (variant === "side" ? 600 : 250)}
    sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    referrerPolicy="strict-origin-when-cross-origin"/>;
}
