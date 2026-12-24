import type { Ownership } from "./api";
import { loadBusinessPackages } from "@/features/payments/api";
import { allowsSocialLinks } from "./business-plans";
import { ownedCardBusiness } from "./profile-card-data";
import { accountNetworks, initialRevision, revisionIssue, updateBody, type Revision } from "./profile-revision";

async function fetchEditable(source: Ownership) {
  if (!Number.isSafeInteger(source.id) || source.id <= 0) throw new Error("Biznes nömrəsi düzgün deyil.");
  const response = await fetch("/api/my/ownerships/" + source.id, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const payload = await response.json();
  if (!response.ok || !ownedCardBusiness(source.id, payload)) throw new Error("Redaktə icazəsi təsdiqlənmədi. Biznesin statusunu yoxlayın.");
  const item = payload.data;
  if (typeof item.title !== "string" || !Array.isArray(item.work_days) || !Array.isArray(item.active_menu_links)
    || !item.socials || typeof item.socials !== "object") throw new Error("Biznes məlumatları tam yüklənmədi.");
  const base = initialRevision({ ...source, ...item });
  return { base, item };
}

export async function loadRevision(source: Ownership) {
  const { base, item } = await fetchEditable(source);
  const social = await loadBusinessPackages(AbortSignal.timeout(8000))
    .then(plans => allowsSocialLinks(item, plans)).catch(() => false);
  // The account response can contain a category name instead of the public category object.
  const details: Ownership = {
    ...source, package: item.package ?? source.package, subdomain: item.subdomain ?? source.subdomain,
    template: item.template ?? source.template, work_schedule: item.work_schedule ?? source.work_schedule,
    address: item.address ?? source.address, website: item.website ?? source.website,
    email: item.email ?? source.email, whatsapp: item.whatsapp ?? source.whatsapp,
  };
  return { base, social, source: details };
}

export async function sendRevision(source: Ownership, base: Revision, draft: Revision) {
  const issue = revisionIssue(draft, base, false);
  if (issue) throw new Error(issue[1]);
  const fresh = await fetchEditable(source);
  if (JSON.stringify(updateBody(fresh.base)) !== JSON.stringify(updateBody(base))) {
    throw new Error("Məlumatlar başqa yerdə dəyişib. Yeni versiyanı açıb düzəlişləri yenidən yoxlayın.");
  }
  if (accountNetworks.some(key => draft[key] !== base[key])) {
    const plans = await loadBusinessPackages(AbortSignal.timeout(8000));
    if (!allowsSocialLinks(fresh.item, plans)) throw new Error("Paketin sosial keçid icazəsi təsdiqlənmədi.");
  }
  const response = await fetch("/api/my/ownerships/" + source.id, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updateBody(draft)), signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) throw new Error(result?.message || "Göndərilmə təsdiqlənmədi. Biznesin statusunu yoxlayın.");
}
