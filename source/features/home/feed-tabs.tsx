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

export function FeedTabs({ active, onChange }: { active: FeedTab; onChange: (tab: FeedTab) => void }) {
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
  }, []);

  return (
    <nav id="home-feed" style={{ scrollMarginTop: 100 }} ref={navRef} className={`feed-tabs ${styles.statusTabs}`} role="tablist" aria-label="Elan bölmələri">
      {feedTabs.map(tab => {
        const Icon = icons[tab.icon];
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            disabled={!ready}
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
