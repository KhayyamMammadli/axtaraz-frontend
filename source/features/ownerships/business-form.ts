import { sectionIssue } from "./section-options";
import type { Coordinates } from "../listings/address-picker";
import type { Ownership } from "./api";
import { businessPhoneNumber, publicBusinessLocation, telegramHandle } from "./business-contact";
import { interval, overlappingDays, type Schedule } from "./business-schedule";
import { accountNetworks, initialRevision, socialLabels, type Network, type Revision } from "./profile-revision";
import type { MenuSettings } from "./profile-menu";
import { publicTeam } from "./team-members";
import { profileTrust } from "./profile-trust";
import { socialLink } from "./social-links";

export type Picture = { id: string; url: string; name: string; file?: File; uploadedName?: string };
export type Pictures = Record<"logo" | "cover" | "gallery", Picture[]>;
export type ExtraRow = { title: string; detail: string; note: string; phone?: string; link?: string; end?: string; consent?: boolean; image?: string };
export const sectionLabels = {
  faq: ["Tez-tez verilən suallar", "Sual", "Cavab", ""],
  videos: ["Videolar", "Videonun adı", "YouTube və ya Vimeo linki", "Qısa təsvir"],
  team: ["Komanda", "Ad və soyad", "Vəzifə", "Haqqında"],
  branches: ["Filiallar", "Filialın adı", "Ünvan", "İş saatları"],
  partners: ["Tərəfdaşlar", "Qurumun adı", "Əməkdaşlıq sahəsi", "Əlavə məlumat"],
  events: ["Tədbirlər", "Tədbirin adı", "Başlama vaxtı", "Məkan"],
  groups: ["Qrup cədvəli", "Proqramın adı", "Başlama vaxtı", "Təlimçi"],
  phones: ["Əlavə telefonlar", "Təyinat", "Telefon", "Əlavə məlumat"],
} as const;
export type Blocks = Record<keyof typeof sectionLabels, ExtraRow[]>;
export const blockKeys = Object.keys(sectionLabels) as (keyof Blocks)[];
export const standardBlockKeys = blockKeys.filter(key => key !== "faq");
export const networks = Object.keys(socialLabels) as Network[];
export type FormData = Record<Network, string> & {
  city: string; subway: string; name: string; slogan: string; about: string;
  phone: string; subdomain: string; profileColor: string; address: string; website: string; email: string; whatsapp: string;
  searchTitle: string; searchDescription: string;
  delivery: boolean; credit: boolean;
};
export type FormState = {
  data: FormData; template: string; schedule: Schedule; coordinates: Coordinates | null;
  blocks: Blocks; pictures: Pictures;
};
export type LocalDraft = Partial<Omit<FormState, "data" | "pictures" | "blocks">> & { blocks?: Partial<Blocks>; pictures?: Partial<Pictures>; data?: Partial<FormData> & { category?: string }; exampleDays?: number[]; exampleMenu?: string[] };
export type Editing = {
  source: Ownership; base: Revision; settings: MenuSettings; home?: MenuSettings; key: string; social: boolean; draft?: LocalDraft;
  back: string; example?: boolean;
};

function point(source?: Ownership): Coordinates | null {
  const lat = source?.latitude ?? source?.lat, lon = source?.longitude ?? source?.lng;
  if (lat == null || lon == null || lat === "" || lon === "") return null;
  const latitude = Number(lat), longitude = Number(lon);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

function existing(images?: (string | undefined | null)[]) {
  return (images ?? []).flatMap((url, index) => url ? [{ id: String(index) + "-" + url, name: "Şəkil " + (index + 1), url }] : []);
}

export function initialForm(edit?: Editing): FormState {
  const source = edit && publicBusinessLocation(edit.source);
  const base = edit?.base;
  const local = edit?.draft;
  const data: FormData = {
    searchTitle: "", searchDescription: "",
    name: base?.title ?? "", slogan: base?.slogan ?? "", about: base?.description ?? "",
    phone: businessPhoneNumber(base?.phone ?? "")?.slice(3) ?? base?.phone ?? "",
    city: String(source?.city?.id ?? ""),
    subway: String(source?.subway?.id ?? ""), address: source?.address ?? "", subdomain: source?.subdomain ?? "", profileColor: "",
    website: source?.website ?? "", email: source?.email ?? "", whatsapp: source?.whatsapp ?? "",
    delivery: !!source?.delivery_available, credit: !!source?.credit_available,
    instagram: base?.instagram ?? "", facebook: base?.facebook ?? "", youtube: base?.youtube ?? "",
    x: base?.x ?? "", telegram: base?.telegram ?? "", tiktok: base?.tiktok ?? "", linkedin: base?.linkedin ?? "",
    ...local?.data,
  };
  // Never silently submit draft links left by creation over newer, approved accounts.
  if (edit && !edit.example) {
    for (const key of accountNetworks) data[key] = edit.base[key];
  }
  return {
    data, template: local?.template ?? source?.template ?? "",
    schedule: local?.schedule ?? source?.work_schedule ?? { timezone: "Asia/Baku" },
    coordinates: local?.coordinates !== undefined ? local.coordinates : point(source),
    pictures: {
      logo: existing([source?.main_image_full || source?.main_image]),
      cover: existing([source?.cover_image_full || source?.cover_image]),
      gallery: existing(source?.images_full ?? source?.images),
      ...local?.pictures,
    },
    blocks: {
      faq: [], videos: [],
      team: source ? publicTeam(source).map(person => ({ title: person.name, detail: person.role, note: person.bio ?? "" })) : [],
      branches: source ? profileTrust(source).locations.map(row => ({ title: row.title, detail: row.address, note: "" })) : [],
      partners: [], events: [], groups: [],
      phones: (source?.additional_phones ?? []).filter(row => row.verified && row.public).map(row => ({
        title: row.purpose === "sales" ? "Satış" : "Dəstək", detail: row.number, note: "",
      })),
      ...local?.blocks,
    },
  };
}

export function formRevision(base: Revision, data: FormData, days: number[], menu: string[]): Revision {
  const draft = { ...base, title: data.name, slogan: data.slogan, description: data.about, phone: data.phone, days, menu };
  for (const key of accountNetworks) draft[key] = data[key];
  return draft;
}

export function scheduleFor(days: number[], schedule: Schedule) {
  return { ...schedule, days: Object.fromEntries(Object.entries(schedule.days ?? {}).filter(([day]) => days.includes(Number(day)))) };
}

export function pendingSocials(edit?: Editing) {
  if (!edit?.social || edit.example) return [];
  return accountNetworks.flatMap(key => {
    const value = edit.draft?.data?.[key]?.trim();
    return value && !edit.base[key].trim() ? [{ key, value }] : [];
  });
}

export function extraIssue(data: FormData, blocks: Blocks, days: number[], schedule: Schedule, socials: boolean, base?: Revision) {
  if (data.website.trim()) {
    try {
      const url = new URL(data.website.trim());
      if (!["https:", "http:"].includes(url.protocol) || url.password || url.username) throw new Error();
    } catch { return "Veb-saytın tam ünvanını yazın."; }
  }
  if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) return "E-poçt ünvanını yoxlayın.";
  if (data.whatsapp.trim() && !businessPhoneNumber(data.whatsapp)) return "WhatsApp nömrəsini yoxlayın.";
  if (socials) for (const key of networks) {
    const text = data[key].trim();
    if (!text || text === base?.[key]) continue;
    if (key === "telegram" ? !telegramHandle(text) : !socialLink(key, text)) {
      return socialLabels[key] + " profil keçidini yoxlayın.";
    }
  }
  if (days.some(day => schedule.days?.[day]?.some(value => !interval(value)))) return "İş saatlarını tam daxil edin.";
  if (overlappingDays(days, schedule).size) return "İş saatları üst-üstə düşür.";
  const phones = new Set([businessPhoneNumber(data.phone)]);
  for (const key of standardBlockKeys) for (const row of blocks[key]) {
    if (!row.title.trim() || !row.detail.trim()) return sectionLabels[key][0] + " bölməsində boş xanaları doldurun və ya sətri silin.";
    const issue = sectionIssue(key, row);
    if (issue) return issue;
    if (key === "phones") {
      const number = businessPhoneNumber(row.detail);
      if (!number || phones.has(number)) return "Əlavə telefon nömrələrini yoxlayın. Təkrar nömrə daxil etməyin.";
      phones.add(number);
    }
  }
}

// Only the fields outside the existing POST/PUT contracts belong to the local draft.
const extraLabels = {
  searchTitle: "Google üçün başlıq", searchDescription: "Google üçün təsvir",
  city: "Şəhər", subway: "Metro", address: "Ünvan", subdomain: "Subdomen", profileColor: "Profil rəngi",
  website: "Veb-sayt", email: "E-poçt", whatsapp: "WhatsApp", delivery: "Çatdırılma", credit: "Kredit",
  linkedin: "LinkedIn", tiktok: "TikTok",
};
export function localChanges(form: FormState, initial: FormState, creating = false) {
  const labels: string[] = [];
  const data: Partial<FormData> = {};
  const draft: LocalDraft = { data };
  const fields = creating ? ["profileColor", "searchTitle", "searchDescription", "website", "email", "whatsapp", "delivery", "credit", ...networks.filter(key => key !== "instagram")] as const
    : Object.keys(extraLabels) as (keyof typeof extraLabels)[];
  for (const key of fields) {
    if (form.data[key] === initial.data[key]) continue;
    Object.assign(data, { [key]: form.data[key] });
    labels.push(key in socialLabels ? socialLabels[key as Network] : extraLabels[key as keyof typeof extraLabels]);
  }
  const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
  if (!creating && form.template !== initial.template) draft.template = form.template; // Retain layouts from older local drafts.
  if (!creating && differs(form.coordinates, initial.coordinates)) { draft.coordinates = form.coordinates; labels.push("Xəritə"); }
  if (differs(form.schedule, initial.schedule)) { draft.schedule = form.schedule; labels.push("İş saatları"); }
  for (const key of blockKeys) if (differs(form.blocks[key], initial.blocks[key])) {
    draft.blocks ??= {};
    draft.blocks[key] = form.blocks[key];
    labels.push(sectionLabels[key][0]);
  }
  if (!creating) for (const key of ["logo", "cover", "gallery"] as const) {
    if (!differs(form.pictures[key].map(row => row.id), initial.pictures[key].map(row => row.id))) continue;
    draft.pictures ??= {};
    draft.pictures[key] = form.pictures[key].map(item => item.file ? { ...item, url: "" } : item);
    labels.push({ logo: "Loqo", cover: "Örtük", gallery: "Qalereya" }[key]);
  }
  return { draft, labels };
}

export function newRevision(source: Ownership, key: string, settings: MenuSettings): Editing {
  return { source, key, base: initialRevision(source), settings, social: true, example: true, back: "/ownerships/" + source.id };
}
