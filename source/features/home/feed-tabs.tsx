"use client";

import { Clock3, Sparkles, Tag } from "lucide-react";
import { useEffect, useRef } from "react";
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
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const tabs = navRef.current?.querySelectorAll('[data-feed-tab]:not([data-feed-tab="premium"])');
    if (!tabs?.length) return;

    const visibleThreshold = 0.5;
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        target.toggleAttribute("data-icon-motion", intersectionRatio >= visibleThreshold);
      }
    }, { threshold: visibleThreshold });

    tabs.forEach(tab => observer.observe(tab));
    return () => {
      observer.disconnect();
      tabs.forEach(tab => tab.removeAttribute("data-icon-motion"));
    };
  }, []);

  return (
    <nav ref={navRef} className={`feed-tabs ${styles.statusTabs}`} role="tablist" aria-label="Elan bölmələri">
      {feedTabs.map(tab => {
        const Icon = icons[tab.icon];
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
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
