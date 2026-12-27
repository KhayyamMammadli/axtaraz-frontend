import { countContact } from "@/features/contact-reveal/reveal-contact";
import { createListingVisit, type ContactEvent } from "./listing-visit";

const visit = createListingVisit(() => window.sessionStorage);

/** The ad page is open: a phone view and a call are counted once each until the visitor goes to another page */
export function openListingVisit(id: string) {
  const page = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const reloaded = page?.type === "reload" && new URL(page.name).pathname === window.location.pathname;
  visit.open(id, reloaded);
  // Back from another page, shown from the browser's memory without a new load
  const shown = (event: PageTransitionEvent) => { if (event.persisted) visit.open(id, false); };
  window.addEventListener("pageshow", shown);
  return () => {
    window.removeEventListener("pageshow", shown);
    visit.close();
  };
}

/** products.phone_view_count / call_count. A tel: click is not proof that the call was connected. */
export async function recordListingContact(id: string, event: ContactEvent) {
  if (!/^[1-9]\d*$/.test(id) || !visit.take(id, event)) return;
  if (!await countContact(event, Number(id))) visit.release(id, event);
}
