import { cache } from "react";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import type { Ownership } from "./api";

export const slugPattern = /^[a-z0-9-]{1,80}$/;
export const storefrontPattern = /^[a-z0-9]{5,30}$/;

async function loadOwnership(path: string, signal?: AbortSignal, fresh = false) {
  const response = await fetch(`${AXTAR_API_BASE_URL}ownerships/${path}`, {
    headers: { Accept: "application/json" },
    ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
    signal: signal ?? AbortSignal.timeout(12000),
  });
  return { status: response.status, payload: response.ok || response.status === 402 ? await response.json() : null };
}

function checked(payload: { success?: boolean; id?: unknown; title?: unknown; data?: unknown } | null) {
  if (!payload || payload.success === false) return null;
  const record = (payload.data && typeof payload.data === "object" ? payload.data : payload) as Ownership;
  if (!Number.isInteger(record.id) || typeof record.title !== "string") throw new Error("Biznes API cavabı düzgün deyil.");
  return record;
}

/** The page of a business is not cached: an approved review shows at once. Metadata and page share one request. */
const loadProfile = cache((path: string) => loadOwnership(path, undefined, true));

export async function getOwnershipById(id: string, signal?: AbortSignal): Promise<Ownership | null> {
  if (!/^[1-9]\d*$/.test(id)) return null;
  const { status, payload } = await loadOwnership(id, signal);
  if (status === 404) return null;
  if (!payload) throw new Error("Biznes məlumatları yüklənmədi.");
  const business = checked(payload);
  if (business && String(business.id) !== id) throw new Error("Biznes API cavabı düzgün deyil.");
  return business;
}

/** Profile of https://axtar.az/own/{slug} */
export async function getOwnershipBySlug(slug: string): Promise<Ownership | null> {
  if (!slugPattern.test(slug)) return null;
  const { status, payload } = await loadProfile("by-slug/" + slug);
  if (status === 404) return null;
  if (!payload) throw new Error("Biznes məlumatları yüklənmədi.");
  return checked(payload);
}

/**
 * Storefront of {subdomain}.axtar.az. `paid: false`: the business has the subdomain but its package does not give it
 * (any more): the API then sends only its slug, the visitor goes to /own/{slug}.
 */
export async function getOwnershipBySubdomain(subdomain: string)
  : Promise<{ business: Ownership; paid: true } | { slug: string | null; paid: false } | null> {
  if (!storefrontPattern.test(subdomain)) return null;
  const { status, payload } = await loadProfile("by-subdomain/" + subdomain);
  if (status === 404) return null;
  if (!payload) throw new Error("Biznes məlumatları yüklənmədi.");
  // The API under Octane answers 200 even for its 402: an unpaid storefront is the body with only `data.slug`
  if (!Number.isInteger(payload.id) && payload.data && !Number.isInteger(payload.data.id)) {
    const slug = payload.data.slug;
    return typeof slug === "string" && slugPattern.test(slug) ? { slug, paid: false } : null;
  }
  const business = checked(payload);
  return business ? { business, paid: true } : null;
}

export { businessPublicHref } from "./business-address";
