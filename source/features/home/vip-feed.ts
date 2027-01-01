import type { HomeFeed } from "./feed-api";
import { appendPage } from "./priority-feed";

type Source = "vip" | "premium";
export type CombinedFeed = HomeFeed & { pages?: Record<Source, number>; seeds?: Partial<Record<Source, number>> };

// Keep separate cursors for unequal feeds. Both requests must succeed before
// advancing, so a retry can never skip one source.
export async function readVipPage(page: number, previous: CombinedFeed | null, read: (source: Source) => Promise<HomeFeed>): Promise<CombinedFeed> {
  const request = (source: Source) => previous?.pages && page > previous.pages[source] ? undefined : read(source);
  const [vip, premium] = await Promise.all([request("vip"), request("premium")]);
  const pages = {
    vip: vip?.lastPage ?? previous?.pages?.vip ?? 0,
    premium: premium?.lastPage ?? previous?.pages?.premium ?? 0,
  };
  const byId = new Map(premium?.items.map(item => [item.id, item]));
  const items = [];
  for (let i = 0; i < Math.max(vip?.items.length ?? 0, premium?.items.length ?? 0); i++) {
    const regular = vip?.items[i];
    const upgraded = premium?.items[i];
    if (regular) items.push(byId.get(regular.id) ?? regular);
    if (upgraded) items.push(upgraded);
  }
  const lastPage = Math.max(pages.vip, pages.premium);
  const total = vip && premium ? vip.total + premium.total : previous?.total ?? vip?.total ?? premium?.total ?? 0;
  const result = appendPage(previous, { items, total, page, lastPage });
  return { ...result, pages, seeds: { vip: vip?.seed ?? previous?.seeds?.vip, premium: premium?.seed ?? previous?.seeds?.premium }, total: page >= lastPage ? result.items.length : total };
}
