import { externalLink, pictureKey, sectionIssue } from "./section-options";
import type { Coordinates } from "../listings/address-picker";
import type { Ownership } from "./api";
import { businessDays, businessPhoneNumber, publicBusinessLocation, telegramHandle } from "./business-contact";
import { interval, overlappingDays, week, type Schedule } from "./business-schedule";
import { menuLabels, socialLabels, type Network } from "./profile-revision";
import type { MenuSettings } from "./profile-menu";
import type { OwnerPage, PageRow, SectionKey } from "./page-api";
import { emptyWork, limits as workLimits, type Work } from "./sector-portfolio";
import { socialLink } from "./social-links";

export type Picture = { id: string; url: string; name: string; file?: File; uploadedName?: string };
export type Pictures = Record<"logo" | "cover" | "gallery", Picture[]>;
export type ExtraRow = {
  title: string; detail: string; note: string;
  phone?: string; link?: string; end?: string; date?: string; salary?: string; consent?: boolean; image?: string;
};
export const sectionLabels = {
  faq: ["Tez-tez verilən suallar", "Sual", "Cavab", ""],
  videos: ["Videolar", "Videonun adı", "YouTube və ya Vimeo linki", "Qısa təsvir"],
  certificates: ["Sertifikatlar", "Sənədin adı", "Verən qurum", "Əlavə məlumat"],
  team: ["Komanda", "Ad və soyad", "Vəzifə", "Haqqında"],
  branches: ["Filiallar", "Filialın adı", "Ünvan", "İş saatları"],
  partners: ["Tərəfdaşlar", "Qurumun adı", "Əməkdaşlıq sahəsi", "Əlavə məlumat"],
  jobs: ["İş elanları", "Vəzifə", "İş yeri və qrafik", "İşin təsviri və müraciət qaydası"],
} as const;
export type BlockKey = keyof typeof sectionLabels;
export type Blocks = Record<BlockKey, ExtraRow[]>;
export const blockKeys = Object.keys(sectionLabels) as BlockKey[];
export const standardBlockKeys = blockKeys.filter(key => key !== "faq");
/** Rows about other people are shown only with their consent */
export const consentKeys: SectionKey[] = ["partners", "team", "works"];
export const jobDays = 30;
/** Feature of the package that opens a section */
export const sectionFeatures: Record<SectionKey, string> = {
  faq: "faq", videos: "videos", certificates: "certificates", partners: "partners", team: "team", branches: "branches", jobs: "jobs", works: "portfolio",
};
export const sectionTitle = (key: SectionKey) => key === "works" ? "Portfolio" : sectionLabels[key][0];
export type SectionRule = { allowed: boolean; max: number };
export const sectionLimits: Record<SectionKey, number> = { faq: 30, videos: 20, certificates: 30, partners: 30, team: 50, branches: 25, jobs: 30, works: 50 };

export const networks = Object.keys(socialLabels) as Network[];
export type FormData = Record<Network, string> & {
  city: string; subway: string; name: string; slogan: string; about: string;
  phone: string; subdomain: string; address: string; website: string; email: string; whatsapp: string;
  delivery: boolean; credit: boolean;
};
export type FormState = {
  data: FormData; schedule: Schedule; coordinates: Coordinates | null; days: number[]; menu: string[];
  blocks: Blocks; works: Work[]; pictures: Pictures;
  /** Pictures of the sections: already saved ones and new files. The rows keep their keys. */
  photos: Picture[];
};
export type Editing = {
  source: Ownership; page: OwnerPage; settings: MenuSettings; home?: MenuSettings; back: string;
};

/** Businesses without a paid address have a technical one ("b" + 24 hex digits): it is never shown */
export function ownSubdomain(value?: string | null) {
  const name = value?.trim().toLowerCase() ?? "";
  return /^b[0-9a-f]{24}$/.test(name) ? "" : name;
}

function point(source?: Ownership): Coordinates | null {
  const lat = source?.latitude ?? source?.lat, lon = source?.longitude ?? source?.lng;
  if (lat == null || lon == null || lat === "" || lon === "") return null;
  const latitude = Number(lat), longitude = Number(lon);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

/** Saved pictures: the id is the stored path, which the API accepts back */
function existing(urls: (string | undefined | null)[] = [], files: (string | undefined | null)[] = []) {
  return urls.flatMap((url, index) => url ? [{ id: files[index] || String(index) + "-" + url, name: "Şəkil " + (index + 1), url }] : []);
}

const text = (value: unknown) => typeof value === "string" ? value : "";
const optional = ["phone", "link", "end", "date", "salary", "image"] as const;
function savedRow(row: PageRow): ExtraRow {
  return {
    title: text(row.title), detail: text(row.detail), note: text(row.note),
    ...Object.fromEntries(optional.flatMap(key => row[key] ? [[key, text(row[key])]] : [])),
    ...(row.consent === true ? { consent: true } : {}),
  };
}
function savedWork(row: PageRow): Work {
  const work: Work = { ...emptyWork, consent: row.consent === true };
  for (const key of Object.keys(workLimits) as (keyof typeof workLimits)[]) work[key] = text(row[key]);
  return row.image ? { ...work, image: text(row.image) } : work;
}

export function initialForm(edit?: Editing): FormState {
  const source = edit && publicBusinessLocation(edit.source);
  const sections = edit?.page.sections;
  const social = (key: Network) => source?.socials?.[key] ?? "";
  const photos = new Map<string, Picture>();
  for (const section of Object.values(sections ?? {})) for (const row of section.rows) {
    const id = text(row.image), url = text(row.image_min) || text(row.image_url);
    if (id && url) photos.set(id, { id, url, name: "Şəkil " + (photos.size + 1) });
  }
  return {
    data: {
      name: source?.title ?? "", slogan: source?.slogan ?? "", about: source?.description ?? "",
      phone: businessPhoneNumber(source?.mobile_number ?? "")?.slice(3) ?? source?.mobile_number ?? "",
      city: String(source?.city?.id ?? ""), subway: String(source?.subway_id ?? ""), address: source?.address ?? "",
      subdomain: ownSubdomain(source?.subdomain),
      website: source?.website ?? "", email: source?.email ?? "", whatsapp: source?.whatsapp ?? "",
      delivery: !!edit?.page.options.delivery, credit: !!edit?.page.options.credit,
      instagram: social("instagram"), facebook: social("facebook"), youtube: social("youtube"), x: social("x"),
      telegram: social("telegram"), tiktok: social("tiktok"), linkedin: social("linkedin"),
    },
    schedule: source?.work_schedule ?? {},
    coordinates: point(source),
    days: businessDays(source?.work_days ?? []),
    menu: [...(source?.active_menu_links ?? [])],
    pictures: {
      logo: existing([source?.main_image_full || source?.main_image], [source?.main_image_file]),
      cover: existing([source?.cover_image_full || source?.cover_image], [source?.cover_image_file]),
      gallery: existing(source?.images_full ?? source?.images, source?.image_files),
    },
    blocks: Object.fromEntries(blockKeys.map(key => [key, (sections?.[key].rows ?? []).map(savedRow)])) as Blocks,
    works: (sections?.works.rows ?? []).map(savedWork),
    photos: [...photos.values()],
  };
}

export function scheduleFor(days: number[], schedule: Schedule): Schedule {
  return { ...schedule, days: Object.fromEntries(Object.entries(schedule.days ?? {}).filter(([day]) => days.includes(Number(day)))) };
}

/** Hours as the API keeps them; null: none are set */
export function scheduleBody(days: number[], schedule: Schedule) {
  const used = Object.fromEntries(Object.entries(scheduleFor(days, schedule).days ?? {}).filter(([, rows]) => rows.length));
  const exceptions = schedule.exceptions ?? {};
  if (!Object.keys(used).length && !Object.keys(exceptions).length) return null;
  return { ...(Object.keys(used).length ? { days: used } : {}), ...(Object.keys(exceptions).length ? { exceptions } : {}) };
}

export function extraIssue(form: FormState, allows: (key: SectionKey) => boolean, socials: boolean, base?: FormState) {
  const { data, blocks, days, schedule } = form;
  if (data.website.trim()) {
    try {
      const url = new URL(data.website.trim());
      if (!["https:", "http:"].includes(url.protocol) || url.password || url.username) throw new Error();
    } catch { return "Veb-saytın tam ünvanını yazın."; }
  }
  if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) return "E-poçt ünvanını yoxlayın.";
  if (data.whatsapp.trim() && !businessPhoneNumber(data.whatsapp)) return "WhatsApp nömrəsini yoxlayın.";
  if (socials) for (const key of networks) {
    const value = data[key].trim();
    if (!value || value === base?.data[key]) continue;
    if (key === "telegram" ? !telegramHandle(value) : !socialLink(key, value)) return socialLabels[key] + " profil keçidini yoxlayın.";
  }
  if (days.some(day => schedule.days?.[day]?.some(value => !interval(value)))) return "İş saatlarını tam daxil edin.";
  if (overlappingDays(days, schedule).size) return "İş saatları üst-üstə düşür.";
  for (const key of standardBlockKeys) {
    if (!allows(key)) continue;
    for (const row of blocks[key]) {
      if (!row.title.trim() || !row.detail.trim()) return sectionLabels[key][0] + " bölməsində boş xanaları doldurun və ya sətri silin.";
      const issue = sectionIssue(key, row);
      if (issue) return issue;
      if (Object.values(row).some(value => typeof value === "string" && /[<>]/.test(value))) return sectionLabels[key][0] + " bölməsində < və > işarələrindən istifadə etməyin.";
    }
  }
}

const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
const keysOf = (pictures: Picture[]) => pictures.map(pictureKey);

export type ProfileField = Exclude<keyof FormData, "delivery" | "credit"> | "map" | "days" | "hours" | "menu" | "logo" | "cover" | "gallery";
export type Change = { field: ProfileField; label: string; before: string; after: string };
const labels: Record<ProfileField, string> = {
  name: "Biznesin adı", slogan: "Sloqan", about: "Haqqımızda", phone: "İş telefonu", whatsapp: "WhatsApp", email: "E-poçt", website: "Veb-sayt",
  ...socialLabels, city: "Şəhər", subway: "Metro", address: "Ünvan", map: "Xəritədə yer", subdomain: "Qısa ünvan",
  days: "İş günləri", hours: "İş saatları", menu: "Səhifənin bölmələri", logo: "Loqo", cover: "Örtük şəkli", gallery: "Qalereya",
};

/** Fields of the profile itself that changed: they go to the admin with one request */
export function profileChanges(initial: FormState, form: FormState): Change[] {
  const describe = ({ data, days, menu, schedule, coordinates, pictures }: FormState, field: ProfileField): [unknown, string] => {
    if (field === "days") { const list = businessDays(days); return [list, list.map(day => week[day - 1]).join(", ")]; }
    if (field === "menu") { const list = [...menu].sort(); return [list, list.map(id => menuLabels[id] ?? id).join(", ")]; }
    if (field === "hours") return [scheduleBody(days, schedule), ""];
    if (field === "map") return [coordinates, ""];
    if (field === "logo" || field === "cover" || field === "gallery") return [keysOf(pictures[field]), field === "gallery" ? pictures.gallery.length + " şəkil" : ""];
    if (field === "phone") { const phone = businessPhoneNumber(data.phone) ?? data.phone; return [phone, phone]; }
    const value = data[field].trim();
    return [value, field === "city" || field === "subway" ? "" : value];
  };
  return (Object.keys(labels) as ProfileField[]).flatMap(field => {
    const [a, before] = describe(initial, field), [b, after] = describe(form, field);
    // The hours follow the days: a day taken away is named once
    if (!differs(a, b) || (field === "hours" && !differs(scheduleBody(form.days, initial.schedule), b))) return [];
    return [{ field, label: labels[field], before, after }];
  });
}

export function sectionRows(key: SectionKey, form: Pick<FormState, "blocks" | "works">): (ExtraRow | Work)[] {
  return key === "works" ? form.works : form.blocks[key];
}
export function sectionChanges(initial: FormState, form: FormState, allows: (key: SectionKey) => boolean): SectionKey[] {
  return (Object.keys(sectionLimits) as SectionKey[]).filter(key => allows(key) && differs(rowsBody(key, initial), rowsBody(key, form)));
}

/** Rows the API takes: filled keys only, `image` still is the key of the picture */
export function rowsBody(key: SectionKey, form: Pick<FormState, "blocks" | "works">): PageRow[] {
  return sectionRows(key, form).map(row => {
    const body: PageRow = {};
    for (const [name, value] of Object.entries(row)) if (typeof value === "string" && value.trim()) body[name] = value.trim();
    if (key === "videos") body.detail = externalLink(String(body.detail ?? ""), true) ?? body.detail;
    if (consentKeys.includes(key)) body.consent = row.consent === true;
    return body;
  });
}

/** Text fields of the create and update requests; the pictures are added by the caller */
export function profileBody(form: FormState, socials: boolean) {
  const { data, coordinates } = form;
  const whatsapp = businessPhoneNumber(data.whatsapp);
  return {
    title: data.name.trim(), slogan: data.slogan.trim(), description: data.about.trim(),
    mobile_number: businessPhoneNumber(data.phone) ?? "", work_days: businessDays(form.days), active_menu_links: form.menu,
    work_schedule: scheduleBody(form.days, form.schedule),
    email: data.email.trim() || null, website: data.website.trim() || null, whatsapp: whatsapp ? "+" + whatsapp : null,
    ...(socials ? Object.fromEntries(networks.map(key => ["social_" + key, data[key].trim() || null])) : {}),
    ...(data.city ? { city_id: Number(data.city) } : {}),
    subway_id: data.city === "1" && data.subway ? Number(data.subway) : null,
    address: data.address.trim() || null,
    latitude: coordinates ? Number(coordinates.latitude.toFixed(7)) : null,
    longitude: coordinates ? Number(coordinates.longitude.toFixed(7)) : null,
  };
}
