import { publishDiscovery } from "../home/discovery-events";
import { isLinkActivation } from "../link-activation";

export function listingClicks(emit = publishDiscovery) {
  const recent = new Map<string, number>();
  return (post: number, listing: number, event: Parameters<typeof isLinkActivation>[0], time = performance.now()) => {
    if (!isLinkActivation(event) || !Number.isSafeInteger(post) || post < 1 || !Number.isSafeInteger(listing) || listing < 1) return;
    const key = post + ":" + listing;
    const previous = recent.get(key);
    if (previous !== undefined && time - previous < 1000) return;
    recent.set(key, time);
    // Distinguish two destinations from one article, and allow consumers to
    // deduplicate a delivery without collecting visitor or listing details.
    const payload = { name: "listing_click", post, listing, eventId: globalThis.crypto?.randomUUID?.() } as const;
    emit(payload);
  };
}
