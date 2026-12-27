export type ContactEvent = "view" | "call";
type Visit = { id: string; sent: ContactEvent[] };
const key = "axtar.listing.visit";

/**
 * One visit of an ad page: every contact event is taken once. A reload of the same page continues the visit (it is kept in
 * the tab's storage), any other page ends it.
 */
export function createListingVisit(storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">) {
  let visit: Visit | null = null;
  let first = true;

  function save() {
    try {
      if (visit) storage().setItem(key, JSON.stringify(visit));
      else storage().removeItem(key);
    } catch { /* Without storage the visit lives until the reload. */ }
  }

  function saved(id: string): ContactEvent[] {
    try {
      const value = JSON.parse(storage().getItem(key) ?? "null") as Visit | null;
      return value?.id === id && Array.isArray(value.sent) ? value.sent.filter(event => event === "view" || event === "call") : [];
    } catch { return []; }
  }

  return {
    /** reloaded: the browser loaded this page again; true only counts for the first ad shown after the load */
    open(id: string, reloaded: boolean) {
      visit = { id, sent: reloaded && first ? saved(id) : [] };
      first = false;
      save();
    },
    close() {
      visit = null;
      save();
    },
    take(id: string, event: ContactEvent) {
      if (visit?.id !== id) visit = { id, sent: [] };
      if (visit.sent.includes(event)) return false;
      visit.sent.push(event);
      save();
      return true;
    },
    /** It could not be sent: the next click may try again */
    release(id: string, event: ContactEvent) {
      if (visit?.id !== id) return;
      visit.sent = visit.sent.filter(item => item !== event);
      save();
    },
  };
}
