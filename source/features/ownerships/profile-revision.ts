import type { Ownership } from "./api";
import { businessDays, businessPhoneNumber } from "./business-contact";
import { week } from "./business-schedule";
import { socialLink } from "./social-links";
import { businessMenuLabels } from "./create-fields";

export const socialLabels = {
  instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", x: "X",
  telegram: "Telegram", linkedin: "LinkedIn", tiktok: "TikTok",
} as const;
export type Network = keyof typeof socialLabels;
export const accountNetworks: Network[] = ["instagram", "facebook", "youtube", "x", "telegram"];
export const menuLabels: Record<string, string> = {
  ...businessMenuLabels, portfolio: "Portfolio", ratings: "Rəylər", branches: "Filiallar", contact: "Əlaqə",
};
const labels = {
  title: "Biznesin adı", slogan: "Sloqan", description: "Haqqımızda", phone: "İş telefonu",
  days: "İş günləri", menu: "Menyu", address: "Ünvan", site: "Veb-sayt", email: "E-poçt",
  hours: "İş saatları", logo: "Loqo", cover: "Örtük şəkli",
  ...socialLabels,
};
export type Revision = Record<Exclude<keyof typeof labels, "menu" | "days">, string> & { menu: string[]; days: number[] };
export type Change = { field: keyof Revision; label: string; before: string; after: string };

export function initialRevision(business: Ownership): Revision {
  const network = (key: Network) => business.socials?.[key] ?? "";
  return {
    title: business.title, slogan: business.slogan ?? "", description: business.description ?? "",
    phone: business.mobile_number ?? "", days: businessDays(business.work_days ?? []),
    menu: [...(business.active_menu_links ?? [])],
    instagram: network("instagram"), facebook: network("facebook"), youtube: network("youtube"),
    telegram: network("telegram"), x: network("x"), tiktok: network("tiktok"), linkedin: network("linkedin"),
    address: business.address ?? "", site: business.website ?? business.url ?? "", email: business.email ?? "",
    hours: "",
    logo: "", cover: "",
  };
}

function describe(row: Revision, key: keyof Revision) {
  if (key === "days") return businessDays(row.days).map(day => week[day - 1]).join(", ");
  if (key === "menu") return [...row.menu].sort().map(id => menuLabels[id] ?? id).join(", ");
  if (key === "phone") return businessPhoneNumber(row.phone) ?? row.phone;
  if (key === "logo" || key === "cover") return row[key] ? "Yeni şəkil" : "Hazırkı şəkil";
  return row[key].trim();
}

export function revisionChanges(original: Revision, draft: Revision): Change[] {
  return (Object.keys(labels) as (keyof Revision)[]).flatMap(field => {
    const before = describe(original, field), after = describe(draft, field);
    return before === after ? [] : [{ field, label: labels[field], before, after }];
  });
}

export function revisionIssue(value: Revision, base: Revision): [keyof Revision, string] | undefined {
  for (const [key, limit] of [["title", 100], ["slogan", 80], ["description", 1000]] as const) {
    if (!value[key].trim() || value[key].length > limit) return [key, labels[key] + " üçün 1–" + limit + " simvol daxil edin."];
  }
  if (!businessPhoneNumber(value.phone)) return ["phone", "Azərbaycan telefon nömrəsini tam daxil edin."];
  if (!businessDays(value.days).length) return ["days", "Ən azı bir iş günü seçin."];
  for (const key of accountNetworks) {
    if (base[key] === value[key] || !value[key].trim()) continue;
    if (key === "telegram" ? !/^(?:https:\/\/t\.me\/|@)?[a-zA-Z][a-zA-Z0-9_]{3,31}\/?$/.test(value[key].trim())
      : !socialLink(key, value[key])) return [key, socialLabels[key] + " hesabını və ya profil keçidini yoxlayın."];
  }
}

export function previewRevision(source: Ownership, value: Revision): Ownership {
  const socials = { ...source.socials };
  for (const key of accountNetworks) socials[key] = value[key].trim();
  return {
    ...source, title: value.title.trim(), description: value.description.trim(), slogan: value.slogan.trim(),
    mobile_number: "+" + businessPhoneNumber(value.phone), work_days: value.days.map(String),
    active_menu_links: value.menu, socials, address: value.address, website: value.site, email: value.email.trim(),
    latitude: source.address === value.address ? source.latitude : undefined,
    longitude: source.address === value.address ? source.longitude : undefined,
    main_image_full: value.logo || source.main_image_full, cover_image_full: value.cover || source.cover_image_full,
  };
}

// The account endpoint replaces every supported field, including social links.
export function updateBody(row: Revision) {
  return {
    title: row.title.trim(), slogan: row.slogan.trim(), description: row.description.trim(),
    mobile_number: businessPhoneNumber(row.phone), work_days: businessDays(row.days), active_menu_links: row.menu,
    ...Object.fromEntries(accountNetworks.map(key => ["social_" + key, row[key].trim()])),
  };
}
