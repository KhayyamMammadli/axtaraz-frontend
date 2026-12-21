import type { Ownership } from "./api";
import { businessPhoneNumber } from "./business-contact";

export type LocalProfile = "birlik" | "tedu";
type CardIdentity = Pick<Ownership, "id" | "status">;

export function isLocalProfile(business: CardIdentity, localProfile?: LocalProfile) {
  return process.env.NODE_ENV !== "production" && (localProfile === "birlik" || localProfile === "tedu")
    && business.id === 0 && business.status === "draft";
}

// A printed QR must outlive the package: it encodes /own/{slug} (that page sends to the subdomain while it is paid)
export function cardDestination(business: CardIdentity & Partial<Pick<Ownership, "slug">>, origin: string, localProfile?: LocalProfile) {
  if (isLocalProfile(business, localProfile)) {
    const url = new URL("/ownerships/" + localProfile, origin);
    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return;
    return { url: url.href, preview: true };
  }
  const slug = Number.isSafeInteger(business.id) && business.id > 0 ? String(business.id) : "";
  if (!slug || business.status !== "active") return;
  const preview = !["https://axtar.az", "https://www.axtar.az"].includes(origin);
  const path = business.slug && /^[a-z0-9-]{1,80}$/.test(business.slug) ? "/own/" + business.slug : "/ownerships/" + slug;
  const url = new URL(path, preview ? origin : "https://axtar.az");
  return { url: url.href, preview };
}

export function contactNumber(raw?: string | null) {
  const normalized = raw && businessPhoneNumber(raw);
  return normalized ? "+" + normalized : "";
}

// The human-readable domain never changes the profile URL encoded in the QR.
export function cardDomain(raw?: string | null) {
  if (typeof raw !== "string") return "";
  const value = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!value || value.length > 253 || !/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/.test(value)) return "";
  if (/(^|\.)axtar\.az$/.test(value)) return "";
  return value;
}

export function profileWebsite(raw?: string | null) {
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.username || url.password || !/^https?:$/.test(url.protocol)) return "";
    return cardDomain(url.hostname);
  } catch { return cardDomain(raw); }
}

export function assignedDomain(value?: string | null) {
  if (typeof value !== "string") return "";
  const name = value.trim().toLowerCase().replace(/\.axtar\.az$/, "");
  return name && /^[a-z0-9]{5,30}$/.test(name) ? name + ".axtar.az" : "";
}

export function ownedCardBusiness(id: number, response: unknown) {
  if (id < 1 || !Number.isSafeInteger(id) || !response || typeof response !== "object") return;
  const { success, data } = response as { success?: boolean; data?: Pick<Ownership, "id" | "status" | "subdomain" | "package"> };
  if (success === true && data?.id === id && data.status === "active") return data;
}

// Use the freshly authenticated package assignment, never a stale public profile's tier.
export function cardSubdomain(record: Pick<Ownership, "package" | "subdomain"> | undefined) {
  const plan = record?.package;
  if (plan?.status !== "active" || typeof plan.title !== "string" || plan.title.trim().toLowerCase() !== "premium") return "";
  return assignedDomain(record?.subdomain);
}
