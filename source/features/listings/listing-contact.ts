export const reportReasons = ["Yanlış məlumat", "Təkrar elan", "Dələduzluq şübhəsi", "Digər"];

export function listingChatLink(id: string, slug: string) {
  return `/messages?${new URLSearchParams({ product_id: id, product_slug: slug })}`;
}

export function reportSubject(id: string, reason: unknown) {
  if (typeof reason !== "string" || !reportReasons.includes(reason)) return null;
  return `Elan №${id} · ${reason}`;
}

export function reportContext(listing: { id: string; title: string; slug: string }) {
  return `Elan №${listing.id} · ${listing.title}\nhttps://axtar.az/ad/${encodeURIComponent(listing.slug)}`;
}

/** Separate the advertised number and the owner's contact. Never invent a sample phone. */
export function listingContact(
  customer: { name: string; last_name: string; mobile_number: string } | null,
  existingPhone?: string,
  business?: { title: string },
) {
  if (business) return { name: business.title, phone: "" };
  return {
    name: [customer?.name, customer?.last_name].filter(Boolean).join(" "),
    phone: existingPhone || customer?.mobile_number || "",
  };
}

/** Only an explicitly published, verified override can replace the business number. */
export function publicContact(
  ad: { contact_number?: unknown; contact_verified?: unknown; contact_public?: unknown },
  businessPhone?: unknown,
) {
  const fallback = typeof businessPhone === "string" ? businessPhone.trim() : "";
  // Older public listings have neither flag. Once either is supplied, require both.
  const legacy = ad.contact_public === undefined && ad.contact_verified === undefined;
  if (!legacy && (ad.contact_public !== true || ad.contact_verified !== true)) return fallback;
  const phone = typeof ad.contact_number === "string" ? ad.contact_number.trim() : "";
  return legacy ? fallback || phone : phone || fallback;
}
