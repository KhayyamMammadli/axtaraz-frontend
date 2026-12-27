import type { HomeFeed, FeedTab } from "./feed-api";
import { mergePublishedListings } from "@/features/listings/merge-published";
import type { Listing } from "@/features/listings/data";
import { followedRecommendations, type FeedInterests } from "./followed-recommendations";

// Restrict the promotion pool to the initial batch of each source.
const recommendationWindow = 25;

function unique(items: Listing[]) {
  const seen = new Set<string>();
  return items.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function appendPage(current: HomeFeed | null, page: HomeFeed) {
  return { ...page, items: unique([...(current?.items ?? []), ...page.items]) };
}

// A tab is a priority, not an exclusion. Never interleave the chronological
// tail with a priority group whose next page is still outstanding.
export function priorityFeed(tab: FeedTab, group: HomeFeed | null, latest: HomeFeed | null, local: Listing[] = [], interests?: FeedInterests) {
  const priority = tab === "latest" ? null : group;
  const ready = tab === "latest" ? !!latest : !!priority;
  const morePriority = !!priority && priority.page < priority.lastPage;
  const first = priority ? priority.items : [];
  const tail = ready && !morePriority && latest ? mergePublishedListings(latest.items, local) : [];
  let items = unique([...first, ...tail]);
  if (tab === "recommended" && ready && interests?.favorites.ownerships.length) {
    const pool = unique([...first.slice(0, recommendationWindow), ...(latest?.items.slice(0, recommendationWindow) ?? []), ...local]);
    const picks = followedRecommendations(pool, interests);
    if (picks.length) {
      const ids = new Set(picks.map(item => item.id));
      items = items.filter(item => !ids.has(item.id));
      picks.forEach((item, i) => items.splice(i * 4, 0, item));
    }
  }
  const next = morePriority ? { tab, page: priority.page + 1 }
    : !latest || latest.page < latest.lastPage ? { tab: "latest" as const, page: (latest?.page ?? 0) + 1 } : undefined;
  const total = next ? Math.max(items.length, Math.max(latest?.total ?? 0, priority?.total ?? 0) + local.length) : items.length;
  return { items, next, total, ready, cursor: next ? (priority?.page ?? 0) + (latest?.page ?? 0) + 1 : undefined };
}
