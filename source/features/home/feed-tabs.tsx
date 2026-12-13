"use client";

import { BadgePercent, Clock3, Gem, Sparkles, Zap } from "lucide-react";
import { feedTabs } from "@/features/listings/data";
import { PremiumCrown } from "@/features/listings/premium-crown";
import type { FeedTab } from "./feed-api";

const icons = { crown: PremiumCrown, gem: Gem, zap: Zap, percent: BadgePercent, sparkles: Sparkles, clock: Clock3 };

export function FeedTabs({ active, onChange }: { active: FeedTab; onChange: (tab: FeedTab) => void }) {
  return (
    <nav className="feed-tabs" role="tablist" aria-label="Elan bölmələri">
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
