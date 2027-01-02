import { ownerStatus } from "./listing-receipt";
import { formatPrice } from "./listing-price";
import type { PromotionChoice, PromotionDays } from "./promotion-tariffs";
import { serviceTime } from "./service-time";
import type { Coordinates } from "./address-picker";
import type { MobileNumber } from "./mobile-numbers";
import type { PlateLayout, PlateNumber } from "./registration-plates";

type DraftFields = Record<"category" | "title" | "price" | "city" | "description" | "address" |
  "store" | "lostAt" | "approximateAt" | "reward", string>;

export function validLostInterval(start: string, end: string, now = Date.now()) {
  const from = serviceTime(start + "+04:00");
  const to = end ? serviceTime(end + "+04:00") : from;
  return from <= to && to <= now;
}

export type ListingDraft = {
  promotion?: PromotionChoice;
  promotionDays?: PromotionDays;
  offline?: boolean;
  requestId?: string;
  data: DraftFields;
  postingTopic?: string;
  deliveryNote?: string;
  attributeLines?: string[];
  fieldValues: Record<number, string>;
  subway: string;
  coordinates: Coordinates | null;
  rewardEnabled: boolean;
  plateDraft: PlateNumber;
  plateLayout: PlateLayout;
  mobileNumberDraft: MobileNumber;
};

/** Scope only to the customer, form and tab. Never reuse upload tokens or account data. */
export function listingDraftKey(customerId: number, variant: string, editId?: number, category?: string) {
  return `axtar:listing:v1:${customerId}:${variant}:${editId ? "edit:" + editId : "new:" + (category || "")}`;
}

function hasText(value: unknown, keys: string[]) {
  return value != null && typeof value === "object" &&
    keys.every(key => typeof (value as Record<string, unknown>)[key] === "string");
}

export function readListingDraft(raw: string | null): ListingDraft | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw);
    if (draft?.requestId !== undefined && (typeof draft.requestId !== "string" ||
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(draft.requestId))) return null;
    if (!hasText(draft?.data, ["category", "title", "price", "city", "description", "address", "store", "lostAt", "approximateAt", "reward"]) ||
        !hasText(draft.plateDraft, ["region", "series", "serial"]) ||
        !hasText(draft.mobileNumberDraft, ["prefix", "digits"]) ||
        !["short", "long"].includes(draft.plateLayout) ||
        typeof draft.subway !== "string" || typeof draft.rewardEnabled !== "boolean" ||
        (draft.postingTopic !== undefined && typeof draft.postingTopic !== "string") ||
        (draft.attributeLines !== undefined && (!Array.isArray(draft.attributeLines) ||
          !draft.attributeLines.every((line: unknown) => typeof line === "string" && !/[\r\n]/.test(line)))) ||
        (draft.offline !== undefined && typeof draft.offline !== "boolean") ||
        !draft.fieldValues || typeof draft.fieldValues !== "object" || Array.isArray(draft.fieldValues) ||
        !Object.entries(draft.fieldValues).every(([key, value]) => /^\d+$/.test(key) && typeof value === "string") ||
        (draft.coordinates !== null && (
          !Number.isFinite(draft.coordinates?.latitude) || Math.abs(draft.coordinates.latitude) > 90 ||
          !Number.isFinite(draft.coordinates?.longitude) || Math.abs(draft.coordinates.longitude) > 180
        ))) return null;
    return draft;
  } catch {
    return null;
  }
}

export function draftStorage(key: string, value?: ListingDraft | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else return readListingDraft(sessionStorage.getItem(key));
  } catch {
    // Private browsing or a full quota must not prevent submitting the form.
  }
  return null;
}

export type SubmissionResult =
  | { state: "confirmed"; productId?: number; status?: ReturnType<typeof ownerStatus> }
  | { state: "unknown" }
  | { state: "rejected"; message: string };

/** The proxy may time out after the upstream has already accepted the ad. */
export async function listingResult(response: Response): Promise<SubmissionResult> {
  const payload = await response.json().catch(() => null);
  if (response.ok && payload?.success === true) {
    const id = payload.data?.id;
    const status = ownerStatus(payload.data?.status);
    return { state: "confirmed", ...(Number.isSafeInteger(id) && id > 0 && { productId: id }), ...(status && { status }) };
  }
  // A duplicate/in-progress response may refer to a successfully saved first attempt.
  if (response.status >= 500 || [408, 409, 425].includes(response.status) || (response.ok && payload?.success !== false)) {
    return { state: "unknown" };
  }
  const errors = payload?.errors && typeof payload.errors === "object"
    ? Object.values(payload.errors).flat().filter(value => typeof value === "string") : [];
  const message = [...new Set(errors)].join(" ") || (typeof payload?.message === "string" ? payload.message : "");
  return { state: "rejected", message: message || "Elanın məlumatlarını yoxlayın." };
}

/** self-files may return only names newly copied on this attempt. */
export function missingCopies(photos: { existingName?: string }[], copied?: ReadonlySet<string>) {
  return [...new Set(photos.flatMap(photo => photo.existingName && !copied?.has(photo.existingName) ? [photo.existingName] : []))];
}

export function recordCopies(requested: readonly string[], added: unknown[], copied: Set<string>) {
  for (const name of added) {
    if (typeof name === "string" && requested.includes(name)) copied.add(name);
  }
  return requested.filter(name => !copied.has(name));
}

// One tab, one short-lived handoff. Only the random token travels via OTP.
// Guest drafts never contain media, a previous user's store or upload keys.
const guestKey = "axtar:listing:login:v1";
const guestLifetime = 15 * 60 * 1000;

export function saveGuestListing(path: string, draft: ListingDraft, now = Date.now()) {
  try {
    const token = crypto.randomUUID();
    const value: ListingDraft = {
      ...draft, requestId: undefined, data: { ...draft.data, store: "" },
    };
    sessionStorage.setItem(guestKey, JSON.stringify({ token, path, expires: now + guestLifetime, value }));
    return token;
  } catch { return undefined; }
}

export function takeGuestListing(path: string, token: string, now = Date.now()) {
  try {
    const entry = JSON.parse(sessionStorage.getItem(guestKey) || "null");
    if (!entry || entry.token !== token || entry.path !== path) return null;
    sessionStorage.removeItem(guestKey);
    if (!Number.isFinite(entry.expires) || entry.expires <= now) return null;
    const draft = readListingDraft(JSON.stringify(entry.value));
    if (!draft || draft.requestId || draft.data.store) return null;
    return draft;
  } catch { return null; }
}

export function lostRewardLabel(enabled: unknown, value: unknown) {
  if (enabled !== true) return "";
  const amount = Number(value);
  if (typeof value !== "boolean" && Number.isFinite(amount) && amount > 0) {
    return formatPrice(amount) + " mükafat";
  }
  return "Mükafat var";
}
