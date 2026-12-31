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

// The API answers these tabs whole: the level, the lower levels, then the ads without a level.
const levelTabs: readonly FeedTab[] = ["premium", "vip", "urgent"];

// Picks join the list by date (ids grow with it). While older pages are outstanding, a pick older
// than the last loaded ad waits for them, so it never moves after it was shown.
function insertByDate(rows: Listing[], picks: Listing[], morePages: boolean) {
  const result = [...rows];
  for (const pick of picks) {
    if (result.some(row => row.id === pick.id)) continue;
    const index = result.findIndex(row => Number(row.id) < Number(pick.id));
    if (index !== -1) result.splice(index, 0, pick);
    else if (!morePages) result.push(pick);
  }
  return result;
}

// Sale and recommended are a priority, not an exclusion: the newest ads follow them. Never interleave
// that tail with a group whose next page is still outstanding.
export function priorityFeed(tab: FeedTab, group: HomeFeed | null, latest: HomeFeed | null, local: Listing[] = [], interests?: FeedInterests) {
  const priority = tab === "latest" ? null : group;
  const ready = tab === "latest" ? !!latest : !!priority;
  const morePriority = !!priority && priority.page < priority.lastPage;
  const first = priority ? priority.items : [];
  const whole = levelTabs.includes(tab);
  const tail = ready && !whole && !morePriority && latest ? mergePublishedListings(latest.items, local) : [];
  let items = unique([...first, ...tail]);
  if (tab === "recommended" && ready && interests?.favorites.ownerships.length) {
    const pool = unique([...first.slice(0, recommendationWindow), ...(latest?.items.slice(0, recommendationWindow) ?? []), ...local]);
    const picks = followedRecommendations(pool, interests);
    items = unique([...insertByDate(first, picks, morePriority), ...tail]);
  }
  const next = morePriority ? { tab, page: priority.page + 1 }
    : whole ? undefined
    : !latest || latest.page < latest.lastPage ? { tab: "latest" as const, page: (latest?.page ?? 0) + 1 } : undefined;
  const total = next ? Math.max(items.length, Math.max(whole ? 0 : latest?.total ?? 0, priority?.total ?? 0) + local.length) : items.length;
  return { items, next, total, ready, cursor: next ? (priority?.page ?? 0) + (latest?.page ?? 0) + 1 : undefined };
}
