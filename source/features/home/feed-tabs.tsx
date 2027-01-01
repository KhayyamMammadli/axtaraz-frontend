"use client";

import { Clock3, Sparkles, Tag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { feedTabs } from "@/features/listings/data";
import { ListingLevelIcon } from "@/features/listings/listing-level-icon";
import { PremiumCrown } from "@/features/listings/premium-crown";
import type { FeedTab } from "./feed-api";
import styles from "./home-listings.module.css";

const icons = {
  crown: PremiumCrown,
  vip: () => <ListingLevelIcon level="vip" />,
  urgent: () => <ListingLevelIcon level="urgent" />,
  tag: Tag,
  sparkles: Sparkles,
  clock: Clock3,
};

export function FeedTabs<T extends FeedTab = FeedTab>({ active, onChange, visible, panel }: {
  active: T; onChange: (tab: T) => void; visible?: readonly T[]; panel?: string;
}) {
  const tabs = feedTabs.filter((tab): tab is typeof tab & { id: T } => !visible || visible.some(key => key === tab.id));
  const tabKey = tabs.map(tab => tab.id).join(",");
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    const selected = nav?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!nav || !selected) return;
    const item = selected.getBoundingClientRect(), viewport = nav.getBoundingClientRect();
    const delta = Math.min(0, item.left - viewport.left) || Math.max(0, item.right - viewport.right);
    if (delta) nav.scrollBy({ left: delta, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [active]);

  useEffect(() => {
    const tabs = Array.from(navRef.current?.querySelectorAll("[data-feed-tab]") ?? []);
    if (!tabs.length) return;

    const visible = new Set<Element>();
    let current: Element | undefined;
    const playNext = () => {
      if (document.hidden) return;
      const candidates = tabs.filter(tab => visible.has(tab));
      const index = current ? candidates.indexOf(current) : -1;
      current?.removeAttribute("data-icon-motion");
      current = candidates.length ? candidates[(index + 1) % candidates.length] : undefined;
      current?.setAttribute("data-icon-motion", "");
    };
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio >= 0.5) visible.add(target);
        else visible.delete(target);
      }
      if (!current || !visible.has(current)) playNext();
    }, { threshold: 0.5 });

    tabs.forEach(tab => observer.observe(tab));
    const timer = window.setInterval(playNext, 2200);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      current?.removeAttribute("data-icon-motion");
    };
  }, [tabKey]);

  return (
    <nav id={panel ? undefined : "home-feed"} style={{ scrollMarginTop: 100 }} ref={navRef} className={`feed-tabs ${styles.statusTabs}`} role="tablist" aria-label={panel ? "Önə çıxan elanlar" : "Elan bölmələri"}>
      {tabs.map((tab, index) => {
        const Icon = icons[tab.icon];
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            disabled={!ready}
            id={panel && panel + tab.id}
            aria-controls={panel}
            tabIndex={panel && active !== tab.id ? -1 : undefined}
            onKeyDown={panel ? event => {
              const target = event.key === "ArrowRight" ? (index + 1) % tabs.length
                : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
                : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : undefined;
              if (target === undefined) return;
              event.preventDefault();
              document.getElementById(panel + tabs[target].id)?.focus();
              onChange(tabs[target].id);
            } : undefined}
            aria-selected={active === tab.id}
            className={active === tab.id ? "feed-tab active" : "feed-tab"}
            data-feed-tab={tab.id}
            onClick={() => onChange(tab.id)}
          >
            <span className="feed-tab-icon" aria-hidden="true"><Icon /></span>
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
