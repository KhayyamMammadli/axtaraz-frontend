// No search text, listing titles, customer identifiers or contact details leave this module.
// The host may subscribe to this event once it has an approved analytics destination.
type DiscoveryEvent =
  | { name: "catalog_open" }
  | { name: "catalog_select" | "catalog_result"; category: number }
  | { name: "first_business" | "first_listing"; elapsed: number }
  | { name: "listing_click" | "contact_click"; post: number; listing?: number; eventId?: string };

export function publishDiscovery(event: DiscoveryEvent) {
  try {
    const key = "axtar:discovery:session";
    const session = window.sessionStorage.getItem(key) || crypto.randomUUID();
    window.sessionStorage.setItem(key, session);
    window.dispatchEvent(new CustomEvent("axtar:discovery", { detail: { ...event, session, variant: "business-first" } }));
  } catch { /* A disabled session store must not block navigation. */ }
}

export function discoverySession(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">, emit = publishDiscovery) {
  const key = "axtar:discovery:";
  return {
    open(now: number) {
      storage.removeItem(key + "pending");
      if (!storage.getItem(key + "start")) storage.setItem(key + "start", String(now));
      if (!storage.getItem(key + "seen")) {
        storage.setItem(key + "seen", "1");
        emit({ name: "catalog_open" });
      }
    },
    first(name: "first_business" | "first_listing", now: number) {
      const start = storage.getItem(key + "start");
      if (!start || storage.getItem(key + name)) return;
      storage.setItem(key + name, "1");
      emit({ name, elapsed: Math.max(0, now - Number(start)) });
    },
    select(category: number) {
      if (!Number.isSafeInteger(category) || category <= 0 || storage.getItem(key + "pending") === String(category)) return;
      storage.setItem(key + "pending", String(category));
      emit({ name: "catalog_select", category });
    },
    result(category: number) {
      if (storage.getItem(key + "pending") !== String(category)) return;
      storage.removeItem(key + "pending");
      emit({ name: "catalog_result", category });
    },
  };
}
