"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { PlacementBanner } from "./banner-slot";
import { useBannerPlacements } from "./use-banners";
import styles from "./banners.module.css";

/** Free space is needed next to the 1300px content: 160px banner + gaps on both sides */
const MIN_WIDTH = 1700;
/** Gap under the visible header, and the top offset when no header is above the banners */
const HEADER_GAP = 24;
const TOP_GAP = 5;
/** Pages that use the whole window or are about the account, and the inside of a business (its profile, create, edit; the business list keeps them) */
const HIDDEN = [/^\/messages/, /^\/login/, /^\/register/, /^\/verify-otp/, /^\/forgot-password/, /^\/payments/, /^\/ownerships\/.+/, /^\/own\/.+/, /^\/ad\/create/];

/** Web left / right banners (placements web_side_left, web_side_right): only on wide desktop windows */
export function SideBanners() {
  const pathname = usePathname() || "/";
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(`(min-width:${MIN_WIDTH}px)`);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const hidden = HIDDEN.some((pattern) => pattern.test(pathname));
  /* Not asked at all on narrow windows: a banner nobody can see must not be loaded or counted */
  const placements = useBannerPlacements(["web_side_left", "web_side_right"], wide && !hidden);
  /* Follow the header's visible bottom edge: with nothing above them the banners start TOP_GAP from the top */
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    if (!wide || hidden) return;
    let frame = 0;
    const header = document.querySelector(".site-header");
    const measure = () => {
      frame = 0;
      const bottom = Math.max(0, header ? header.getBoundingClientRect().bottom : 0);
      /* No header in view → TOP_GAP; the gap grows smoothly to HEADER_GAP as the header comes in */
      setTop(bottom + Math.min(HEADER_GAP, TOP_GAP + bottom));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    const observer = header ? new ResizeObserver(schedule) : null;
    if (header && observer) observer.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [wide, hidden, pathname]);
  if (!wide || hidden || !placements) return null;
  const slotStyle = top === null ? undefined : { top, transition: "none" };
  return <>
    {placements.web_side_left && <aside className={`${styles.sideSlot} ${styles.sideLeft}`} style={slotStyle} aria-label="Reklam"><PlacementBanner placement={placements.web_side_left} variant="side"/></aside>}
    {placements.web_side_right && <aside className={`${styles.sideSlot} ${styles.sideRight}`} style={slotStyle} aria-label="Reklam"><PlacementBanner placement={placements.web_side_right} variant="side"/></aside>}
  </>;
}
