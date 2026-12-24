import { categorySector } from "./sector-catalog";
import type { Ownership } from "./api";
import { isAcademy } from "./business-cards";
import { isBirlik } from "./business-contact";
import type { MenuItem } from "./profile-menu";

export const sectors = {
  general: { title: "Ümumi", catalog: "", team: "Komandamız" },
  education: { title: "Təhsil və təlim", catalog: "Təlimlər", team: "Təlimçilər" },
  association: { title: "Biznes birliyi", catalog: "Üzvlük", team: "İdarə heyəti" },
  retail: { title: "Pərakəndə satış", catalog: "Məhsullar", team: "Komandamız" },
  dining: { title: "Restoran və kafe", catalog: "Menyu", team: "Komandamız" },
  clinic: { title: "Klinika", catalog: "Tibbi xidmətlər", team: "Həkimlər" },
  salon: { title: "Gözəllik salonu", catalog: "Xidmətlər", team: "Ustalar" },
  realty: { title: "Əmlak agentliyi", catalog: "Əmlak kataloqu", team: "Agentlər" },
  construction: { title: "Tikinti şirkəti", catalog: "Layihələr", team: "Komandamız" },
  auto: { title: "Avtosalon", catalog: "Avtomobillər", team: "Komandamız" },
  travel: { title: "Turizm", catalog: "Turlar", team: "Komandamız" },
  hotel: { title: "Hotel", catalog: "Otaqlar", team: "Komandamız" },
  consulting: { title: "Konsaltinq", catalog: "Konsaltinq", team: "Ekspertlər" },
  legal: { title: "Hüquq şirkəti", catalog: "Hüquqi xidmətlər", team: "Hüquqşünaslar" },
  wholesale: { title: "İstehsal və topdansatış", catalog: "Topdansatış", team: "Komandamız" },
  services: { title: "Xidmət şirkəti", catalog: "Xidmətlər", team: "Mütəxəssislər" },
  carService: { title: "Avtoservis", catalog: "Servis xidmətləri", team: "Ustalar" },
  parts: { title: "Ehtiyat hissələri", catalog: "Ehtiyat hissələri", team: "Komandamız" },
  rental: { title: "İcarə", catalog: "İcarə kataloqu", team: "Komandamız" },
  logistics: { title: "Logistika", catalog: "Daşınma xidmətləri", team: "Komandamız" },
  it: { title: "İT və texnologiya", catalog: "İT xidmətləri", team: "Mütəxəssislər" },
  marketing: { title: "Reklam və dizayn", catalog: "Reklam xidmətləri", team: "Komandamız" },
  accounting: { title: "Mühasibat və audit", catalog: "Mühasibat xidmətləri", team: "Mühasiblər" },
  insurance: { title: "Sığorta", catalog: "Sığorta növləri", team: "Agentlər" },
  agriculture: { title: "Kənd təsərrüfatı", catalog: "Aqrar məhsullar", team: "Komandamız" },
  jobs: { title: "İşə qəbul", catalog: "İş elanları", team: "Mütəxəssislər" },
  sport: { title: "İdman və fitnes", catalog: "Məşqlər", team: "Məşqçilər" },
  photography: { title: "Foto və video", catalog: "Çəkilişlər", team: "Fotoqraflar" },
  vet: { title: "Baytarlıq və heyvanlara qulluq", catalog: "Heyvanlara qulluq", team: "Mütəxəssislər" },
  events: { title: "Tədbirlərin təşkili", catalog: "Tədbir xidmətləri", team: "Komandamız" },
  repair: { title: "Təmir və quraşdırma", catalog: "Təmir xidmətləri", team: "Ustalar" },
  ngo: { title: "İctimai təşkilat", catalog: "Proqramlar", team: "İdarə heyəti" },
  lost: { title: "İtmiş əşyalar", catalog: "İtmiş əşyalar", team: "Komandamız" },
  pets: { title: "Heyvanlar", catalog: "Heyvanlar", team: "Komandamız" },
} as const;
export type Sector = keyof typeof sectors;

export function isSector(value: unknown): value is Sector {
  return typeof value === "string" && Object.hasOwn(sectors, value);
}

export function defaultSector(business: Pick<Ownership, "id" | "subdomain" | "category">): Sector {
  if (isAcademy(business)) return "education";
  if (isBirlik(business)) return "association";
  const title = business.category?.title?.trim().toLocaleLowerCase("az");
  if (!title) return categorySector(business.category?.id);
  const exact = Object.entries(sectors).find(([, item]) => item.title.toLocaleLowerCase("az") === title);
  if (exact && isSector(exact[0])) return exact[0];
  if (/^(təlim|təhsil|kurslar)/.test(title)) return "education";
  if (/^(sahibkarlar birliyi|biznes assosiasiyası)/.test(title)) return "association";
  if (title === "daşınmaz əmlak") return "realty";
  if (title === "avtomobillər") return "auto";
  return categorySector(business.category?.id);
}

export type CourseInfo = { field?: string; schedule?: string; trainer?: string; selfStudy?: string; interest: boolean };

// Read only the named public fields. Text supplied by a seller never provides a destination URL.
export function courseInfo(description?: string): CourseInfo | undefined {
  if (typeof description !== "string" || !/Canlı təlim:|Self-Study paketi:|Yeni qrup üçün maraq toplanır/i.test(description)) return;
  const text = description.replace(/<br\s*\/?>|<\/p>/gi, "\n").replace(/<[^>]+>/g, " ").trim();
  const field = text.match(/(?:^|\n)\s*Sahə:\s*([^\n]{1,90})/i)?.[1].trim();
  const live = text.match(/(?:^|\n)\s*Canlı təlim:[ \t]*([^\n]{1,240})/i)?.[1];
  const schedule = live?.split(/\.\s+(?:Təlimçi|Qiymət):/i)[0].trim().replace(/\.$/, "");
  const trainer = live?.match(/Təlimçi:\s*([\p{L}’' -]{2,72})(?:\.|$)/u)?.[1].trim();
  const selfStudy = text.match(/Self-Study paketi:[ \t]*([^.\n]{1,80})/i)?.[1].trim();
  const interest = /Yeni qrup üçün maraq toplanır/i.test(text);
  if (!schedule && !selfStudy && !interest) return;
  return { field, schedule, trainer, selfStudy, interest };
}

export function activitySections(sector: Sector, options: {
  catalog: boolean; groups: boolean; trainers: boolean; team: boolean; birlik: boolean;
}): MenuItem[] {
  const items: MenuItem[] = [];
  const config = sectors[sector];
  if (sector === "association" && options.birlik) {
    items.push({ id: "membership", label: "Üzvlük" }, { id: "events", label: "Tədbirlər" });
  } else if (config.catalog && options.catalog) {
    items.push({ id: "catalog", label: config.catalog });
  }
  if (sector === "education" && options.groups) items.push({ id: "schedule", label: "Qrup cədvəli" });
  if (sector === "education" && options.trainers) items.push({ id: "trainers", label: "Təlimçilər" });
  else if (options.team && sector !== "general") items.push({ id: "team", label: config.team });
  return items;
}
