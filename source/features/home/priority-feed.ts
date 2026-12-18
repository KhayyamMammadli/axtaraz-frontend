import type { HomeFeed, FeedTab } from "./feed-api";
import type { Listing } from "@/features/listings/data";
import { withAcademyCourses } from "./academy-feed";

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
export function priorityFeed(tab: FeedTab, group: HomeFeed | null, latest: HomeFeed | null, courses: Listing[]) {
  const priority = tab === "latest" ? null : group;
  const ready = tab === "latest" ? !!latest : !!priority;
  const morePriority = !!priority && priority.page < priority.lastPage;
  const first = priority ? withAcademyCourses(priority.items, courses, tab) : [];
  const tail = ready && !morePriority && latest ? withAcademyCourses(latest.items, courses, "latest") : [];
  const items = unique([...first, ...tail]);
  const next = morePriority ? { tab, page: priority.page + 1 }
    : !latest || latest.page < latest.lastPage ? { tab: "latest" as const, page: (latest?.page ?? 0) + 1 } : undefined;
  const total = next ? Math.max(latest?.total ?? 0, priority?.total ?? 0) + withAcademyCourses([], courses, "latest").length : items.length;
  return { items, next, total, ready, cursor: next ? (priority?.page ?? 0) + (latest?.page ?? 0) + 1 : undefined };
}
