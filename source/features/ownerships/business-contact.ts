import type { Ownership } from "./api";
import { birlikId, isAcademy } from "./business-cards";

export { birlikId };
export const birlikAddress = "Bakı, Əhməd Rəcəbli küçəsi 233, Çinar Park Biznes Mərkəzi, bina 6, blok B, 5-ci mərtəbə";

export function isBirlik(business: Pick<Ownership, "id" | "subdomain">) {
  return business.id === birlikId && business.subdomain === "birlik";
}

// Public contact details for profiles whose API response omits the address.
// An explicitly cleared or updated address always takes precedence.
export function publicBusinessLocation(business: Ownership): Ownership {
  if (business.address !== undefined) return business;
  if (isBirlik(business)) return { ...business, address: birlikAddress };
  if (!isAcademy(business)) return business;
  return {
    ...business,
    address: "Bakı, Mehdi Hüseyn küçəsi 1",
    latitude: business.latitude ?? business.lat ?? 40.35717134207949,
    longitude: business.longitude ?? business.lng ?? 49.82639231470553,
  };
}

export function formatBusinessAddress(address?: string | null) {
  return (address ?? "").split(/[,\r\n]+/)
    .map(part => part.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(", ");
}

// Keep indoor directions in the profile and clipboard, outside the map query.
export function mapSearchAddress(address: string) {
  return address.split(/,\s*(?:blok\s+|mənzil\s+|\d+-[a-zıü]+\s+mərtəbə)/iu, 1)[0].trim() || address;
}

export function wazeDirections(destination: string, hasCoordinates: boolean) {
  const params = new URLSearchParams();
  params.set(hasCoordinates ? "ll" : "q", destination);
  if (hasCoordinates) params.set("navigate", "yes");
  params.set("utm_source", "axtar.az");
  return "https://www.waze.com/ul?" + params;
}

/** Normalize complete Azerbaijani phone numbers without silently dropping extra digits. */
export function businessPhoneNumber(value: string) {
  if (!/^\+?[\d ()-]+$/.test(value.trim())) return undefined;
  if (value.trim().startsWith("+") && !/^994\d{9}$/.test(value.replace(/\D/g, ""))) return undefined;
  const digits = value.replace(/\D/g, "");
  const local = digits.replace(/^(994|0)(?=\d{9}$)/, "");
  return /^[1-9]\d{8}$/.test(local) ? `994${local}` : undefined;
}

export function telegramHandle(value?: string | null) {
  const text = value?.trim();
  if (!text) return;
  const match = text.match(/^(?:https?:\/\/(?:www\.)?(?:t\.me|telegram\.me)\/|@)?([a-zA-Z][a-zA-Z0-9_]{3,31})\/?$/i);
  return match && !/^(share|proxy|login|joinchat|addstickers|socks|confirmphone|invoice)$/i.test(match[1]) ? match[1] : undefined;
}

export function businessWhatsApp(number?: string | null) {
  const phone = businessPhoneNumber(number ?? "");
  if (phone) return { href: "https://wa.me/" + phone, label: "WhatsApp", recipient: "+" + phone };
}

/** A business ID is never a product ID or a conversation ID. Only offer that profile's published channels. */
export function businessQuestionChannels(business: Pick<Ownership, "id" | "socials" | "whatsapp" | "email">) {
  const channels: { businessId: number; href: string; label: string; recipient: string }[] = [];
  if (!Number.isSafeInteger(business.id) || business.id < 1) return channels;
  const whatsapp = businessWhatsApp(business.whatsapp);
  if (whatsapp) channels.push({ businessId: business.id, ...whatsapp });
  const email = business.email?.trim();
  if (email && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email)) {
    channels.push({ businessId: business.id, href: "mailto:" + email, label: "E-poçt", recipient: email });
  }
  const handle = telegramHandle(business.socials?.telegram);
  if (handle) channels.push({ businessId: business.id, href: `https://t.me/${handle}`, label: "Telegram", recipient: `@${handle}` });
  return channels;
}

export function businessChatContacts<T extends { id: number; ownerId: number; slug: string }>(businessId: number, inventory: T[]) {
  if (!Number.isSafeInteger(businessId) || businessId <= 0) return [];
  return inventory.filter(item => item.ownerId === businessId && Number.isSafeInteger(item.id) && item.id > 0 && item.slug?.trim());
}

export function businessDays(days: readonly (number | string)[]) {
  return [...new Set(days.map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 7))].sort((a, b) => a - b);
}

export function publicPhones(business: Pick<Ownership, "mobile_number" | "additional_phones">) {
  const seen = new Set([businessPhoneNumber(business.mobile_number ?? "")]);
  const phones = Array.isArray(business.additional_phones) ? business.additional_phones : [];
  return phones.flatMap(phone => {
    if (phone?.verified !== true || phone.public !== true || typeof phone.number !== "string") return [];
    const number = businessPhoneNumber(phone.number);
    if (!number || seen.has(number) || (phone.purpose !== "sales" && phone.purpose !== "support")) return [];
    seen.add(number);
    return [{ number: "+" + number, label: phone.purpose === "sales" ? "Satış" : "Dəstək" }];
  });
}

export function responseTime(stats: Ownership["response_stats"]) {
  if (stats?.sufficient !== true || !Number.isFinite(stats.median_minutes) || stats.median_minutes < 0) return;
  return stats.median_minutes < 1 ? "1 dəqiqədən az" : Math.round(stats.median_minutes) + " dəqiqə";
}

export function subwayDistance(business: Pick<Ownership, "city" | "subway" | "latitude" | "longitude" | "lat" | "lng">) {
  const station = business.subway;
  if (business.city?.id !== 1 || business.city.verified === false || station?.verified !== true || !Number.isSafeInteger(station.id) || station.id <= 0
    || typeof station.title !== "string" || !station.title.trim()) return;
  const lat = Number(business.latitude ?? business.lat);
  const lon = Number(business.longitude ?? business.lng);
  const valid = (x: number, y: number) => x > 39 && x < 42 && y > 48 && y < 51;
  if (!valid(lat, lon) || !valid(station.latitude, station.longitude)) return;
  const radians = Math.PI / 180;
  const square = Math.sin((station.latitude - lat) * radians / 2) ** 2
    + Math.cos(lat * radians) * Math.cos(station.latitude * radians) * Math.sin((station.longitude - lon) * radians / 2) ** 2;
  const metres = Math.round(12742000 * Math.asin(Math.sqrt(square)));
  const distance = metres < 1000 ? metres + " m" : (metres / 1000).toLocaleString("az-AZ", { maximumFractionDigits: 1 }) + " km";
  return station.title.trim() + " m. · " + distance + " (düz xətt üzrə)";
}
