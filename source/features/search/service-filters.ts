import { AD_TYPES } from "@/features/listings/ad-types";
import type { Listing } from "@/features/listings/data";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import type { SearchFilters } from "./api";
import { declaredDelivery, describedDelivery } from "./listing-delivery";

export const SERVICES_CATEGORY = "4";
export const SERVICE_TYPE_FIELD = "srv_type";

type ServiceListing = Pick<Listing, "title" | "description" | "formFieldValues" | "adType">;
type ServiceChoice = readonly [value: string, label: string, evidence?: RegExp];
type ServiceField = {
  id: string;
  label: string;
  native?: number;
  advanced?: boolean;
  choices: readonly ServiceChoice[];
  veto?: RegExp;
  offersOnly?: boolean;
};

type ServiceOption = { value: string; label: string; count: number };
export type ServiceFilterOptions = Partial<Record<string, ServiceOption[]>>;

function serviceType(label: string, choices: readonly ServiceChoice[], native?: number): ServiceField {
  return { id: SERVICE_TYPE_FIELD, label, native, choices };
}

const condition: ServiceField = {
  id: "srv_condition", label: "Vəziyyət", native: 8, offersOnly: true, advanced: true,
  choices: [
    ["1", "Yeni", /\b(?:tam yeni|yenidir|istifade olunmayib)\b|(?:^|[,.])\s*yeni\s*(?=[,.]|$)/],
    ["0", "İşlənmiş", /\b(?:islenmis|islenib|ikinci el|istifade olunub)\b/],
  ],
};

const delivery: ServiceField = {
  id: "srv_delivery", label: "Çatdırılma", native: 9, offersOnly: true, advanced: true,
  choices: [["1", "Var"], ["0", "Yoxdur"]],
};

const warranty: ServiceField = {
  id: "srv_warranty", label: "Zəmanət", offersOnly: true, advanced: true,
  choices: [["yes", "Var", /\b(?:\d+\s*(?:ay|il)\s+zemanet|zemanet[, :]*\d+\s*(?:ay|il)|zemanet (?:var|verilir))\b/]],
  veto: /\bzemanet\s+(?:yoxdur|verilmir|daxil deyil)\b/,
};

const onsite: ServiceField = {
  id: "srv_onsite", label: "Ünvana gəlir", offersOnly: true, advanced: true,
  choices: [["yes", "Bəli", /\b(?:eve gelis\w*|eve gelib|unvana gel\w*)\b/]],
  veto: /\b(?:eve|unvana)\s+(?:gelmir\w*|gelis yoxdur|getmir\w*)\b/,
};

const rentalPeriod: ServiceField = {
  id: "srv_period", label: "İcarə müddəti", offersOnly: true,
  choices: [
    ["daily", "Günlük", /\b(?:gundelik|gunluk|sutkalik)\b/],
    ["hourly", "Saatlıq", /\bsaatliq\b/],
    ["monthly", "Aylıq", /\bayliq\b/],
  ],
};

const fieldsByCategory: Readonly<Record<string, readonly ServiceField[]>> = {
  "32": [condition, delivery],
  "85": [
    serviceType("Avadanlıq kateqoriyası", [
      ["4039", "Restoran üçün", /\b(?:restoran|kafe)\w*\s+(?:ve\s+(?:restoran|kafe)\w*\s+)?ucun\b/],
      ["38738", "Soyuducu avadanlıq", /\bsoyuducu\s+(?:vitrin|avadanliq)\w*\b/],
    ], 84),
    { id: "srv_equipment", label: "Avadanlıq növü", native: 85, choices: [
      ["coffee-machine", "Kofe aparatı", /\b(?:kofe|qehve)\s+aparat\w*\b/],
      ["refrigerated-display", "Soyuducu vitrin", /\bsoyuducu\s+vitrin\w*\b/],
    ] }, condition, delivery,
  ],
  "86": [
    serviceType("Məhsul kateqoriyası", [["38276", "Videomüşahidə", /\b(?:videomusahide|musahide\s+kamerasi|kamera\s+ve\s+tehlukesizlik)\b/]], 86),
    { id: "srv_equipment", label: "Məhsul növü", native: 87, choices: [["camera", "Kamera", /\bkamera\w*\b/]] },
    { id: "srv_installation", label: "Quraşdırma", offersOnly: true, advanced: true,
      choices: [["yes", "Var", /\bqurasdirma\b/]],
      veto: /\bqurasdirma\s+(?:yoxdur|edilmir|olunmur|daxil deyil)\b/ }, warranty,
  ],
  "87": [
    serviceType("Xidmətin növü", [["7639", "Təmir xidmətləri", /\b(?:menzil|ofis|ev)\w*\s+(?:ve\s+ofis\w*\s+)?temir\w*\b|\b(?:kosmetik|kapital)\s+temir\b/]], 88),
    { id: "srv_renovation", label: "Təmirin miqyası", choices: [
      ["cosmetic", "Kosmetik", /\bkosmetik\s+(?:ve\s+kapital\s+)?temir\b/],
      ["capital", "Kapital", /\bkapital\s+temir\b/],
    ] },
  ],
  "88": [
    serviceType("Xidmətin növü", [["34942", "Məişət texnikalarının təmiri", /\b(?:paltaryuyan|soyuducu|meiset\s+texnika)\w*\b/]], 89),
    { id: "srv_equipment", label: "Təmir olunan cihaz", choices: [
      ["washing-machine", "Paltaryuyan", /\bpaltaryuyan\w*\b/],
      ["refrigerator", "Soyuducu", /\bsoyuducu\w*\b/],
    ] }, onsite, warranty,
  ],
  "89": [
    serviceType("İcarə növü", [["40752", "Avtomobil icarəsi", /\brent\s+a\s+car\b|\bavtomobil\s+icare\w*\b/]], 90),
    rentalPeriod,
    { id: "srv_deposit", label: "Depozit", offersOnly: true, advanced: true,
      choices: [["none", "Depozitsiz", /\b(?:depozit\s+(?:yoxdur|teleb\s+olunmur)|depozitsiz)\b/]],
      veto: /\bdepozit\s+(?:var|teleb\s+olunur)\b/ },
  ],
  "90": [serviceType("Avadanlıq növü", [["construction", "Tikinti avadanlığı", /\btikinti\s+avadanliq\w*\b/]]), rentalPeriod],
  "91": [serviceType("Xidmətin növü", [
    ["logo", "Loqo dizaynı", /\b(?:loqo|logo)\b/],
    ["brand-identity", "Korporativ üslub", /\bkorporativ\s+uslub\b/],
  ])],
  "92": [serviceType("Xidmətin növü", [
    ["website", "Vebsayt hazırlanması", /\b(?:vebsayt|veb\s*sayt|web\s*site)\w*\b/],
    ["mobile-app", "Mobil tətbiq hazırlanması", /\bmobil\s+tetbiq\w*\b/],
  ])],
  "93": [serviceType("Xidmətin növü", [], 91)],
  "94": [
    serviceType("Kursun istiqaməti", [
      ["english", "İngilis dili", /\bingilis\s+dili\b/],
      ["ielts", "IELTS hazırlığı", /\bielts\b/],
    ]),
    { id: "srv_format", label: "Dərsin formatı", choices: [["group", "Qrup dərsi", /\b(?:qruplar|qrup\s+ders\w*)\b/]] },
  ],
  "95": [serviceType("Xidmətin növü", [
    ["assembly", "Mebel yığılması", /\bmebel\s+yigilma\w*\b/],
    ["repair", "Mebel təmiri", /\bmebel\s+(?:yigilmasi\s+ve\s+)?temir\w*\b/],
  ]), onsite],
  "96": [serviceType("Xidmətin növü", [], 92)],
  "97": [serviceType("Təmizliyin növü", [
    ["home", "Mənzil təmizliyi", /\b(?:menzil|ev)\s+(?:ve\s+ofis\s+)?temizli\w*\b/],
    ["office", "Ofis təmizliyi", /\bofis\s+temizli\w*\b/],
    ["post-renovation", "Təmirdən sonra təmizlik", /\btemirden\s+sonra\s+temizli\w*\b/],
  ])],
  "102": [serviceType("Çəkiliş növü", [
    ["photo", "Foto çəkilişi", /\bfoto(?:qraf|\s+cekilis)\w*\b|\bfoto\s*\+\s*video\b/],
    ["video", "Video çəkilişi", /\bvideo\s+cekilis\w*\b|\bfoto\s*\+\s*video\b/],
  ])],
  "106": [serviceType("Hüquqi xidmətin növü", [
    ["consultation", "Hüquqi məsləhət", /\bhuquqi\s+meslehet\w*\b/],
    ["court", "Məhkəmə təmsilçiliyi", /\bmehkeme\s+temsilcili\w*\b/],
  ])],
  "107": [
    serviceType("Tərcümənin növü", [
      ["written", "Yazılı", /\byazili\s+(?:ve\s+sifahi\s+)?tercume\w*\b/],
      ["oral", "Şifahi", /\bsifahi\s+tercume\w*\b/],
    ]),
    { id: "srv_certification", label: "Təsdiq", offersOnly: true, advanced: true,
      choices: [["notarial", "Notarial təsdiq", /\bnotarial\s+tesdiq\w*\b/]] },
  ],
  "109": [serviceType("Xidmətin növü", [
    ["53832", "Qruminq", /\b(?:qruminq|grooming|sac\s+qirxma)\b/],
    ["walking", "Gəzdirmə", /\b(?:gezdirme|gundelik\s+gezinti)\w*\b/],
  ], 93)],
};

export function isServiceCategory(categoryId?: string) {
  return categoryId === SERVICES_CATEGORY || categoryId === "32"
    || Boolean(categoryId && /^(?:8[5-9]|9\d|10\d|110)$/.test(categoryId));
}

export function getServiceFilterFields(categoryId?: string): readonly ServiceField[] {
  return categoryId && Object.hasOwn(fieldsByCategory, categoryId) ? fieldsByCategory[categoryId] : [];
}

export function isServiceFilterValue(field: ServiceField, value: string) {
  return field.choices.some(([key]) => key === value)
    || (field.id === SERVICE_TYPE_FIELD && field.native !== undefined && /^\d{1,8}$/.test(value));
}

export function withoutServiceFilters(filters: SearchFilters): SearchFilters {
  const fields = new Set(getServiceFilterFields(filters.categoryId).map(field => field.id));
  return { ...filters, attrs: Object.fromEntries(Object.entries(filters.attrs ?? {}).filter(([key]) => !fields.has(key))) };
}

function normalize(text: string) {
  return text.replace(/<[^>]+>|&nbsp;/gi, " ").toLocaleLowerCase("az").normalize("NFKD")
    .replace(/\p{M}/gu, "").replace(/[əı]/g, letter => letter === "ə" ? "e" : "i").replace(/\s+/g, " ").trim();
}

export function serviceInventory(filters: SearchFilters, catalog: readonly ListingFieldOption[] = []) {
  const fields = getServiceFilterFields(filters.categoryId);
  const available = fields.map(field => {
    const native = catalog.find(entry => entry.id === field.native);
    const official = new Map(native?.options.filter(option => !option.disabled).map(option => [option.index, option.value]));
    const labels = new Map(field.choices.map(([value, label]) => [value, label]));
    official.forEach((label, value) => labels.set(value, label));
    const selected = filters.attrs?.[field.id] ?? [];
    return { field, labels, official, selected };
  });

  function values(item: ServiceListing, option: (typeof available)[number]) {
    const { field, labels } = option;
    if (field.offersOnly && item.adType && item.adType !== AD_TYPES.OFFER) return [];
    const raw = field.native !== undefined ? item.formFieldValues?.[field.native]?.toString().trim() : undefined;
    if (field.native === 9) {
      const value = raw ? declaredDelivery(raw) : describedDelivery(item.title, item.description ?? "");
      return value === undefined ? [] : [value ? "1" : "0"];
    }
    if (raw) {
      const normalized = normalize(raw);
      const exact = [...labels].find(([value, label]) => value === raw || normalize(label) === normalized);
      if (exact) return [exact[0]];
      if (field.native === 8) {
        if (/^(?:true|yes|beli|on)$/.test(normalized)) return ["1"];
        if (/^(?:false|no|xeyr|off)$/.test(normalized)) return ["0"];
      }
      if (field.id === "srv_equipment") return field.choices.filter(([, , pattern]) => pattern?.test(normalized)).map(([value]) => value);
      return [];
    }
    const text = `${normalize(item.title)}. ${normalize(item.description ?? "")}`;
    if (field.veto?.test(text)) return [];
    const matches = field.choices.filter(([, , pattern]) => pattern?.test(text)).map(([value]) => value);
    if (field.native === 8 && matches.length !== 1) return [];
    return matches;
  }

  return {
    hasSelected: available.some(({ selected }) => selected.length > 0),
    matches: (item: ServiceListing) => available.every(option => !option.selected.length || values(item, option).some(value => option.selected.includes(value))),
    options(items: readonly ServiceListing[]): ServiceFilterOptions {
      return Object.fromEntries(available.flatMap(option => {
        const counts = new Map<string, number>();
        for (const item of items) {
          for (const value of values(item, option)) counts.set(value, (counts.get(value) ?? 0) + 1);
        }
        const valuesToShow = new Set([...counts.keys(), ...option.official.keys(), ...option.selected]);
        const facets = [...valuesToShow].flatMap(value => {
          const label = option.labels.get(value);
          return label ? [{ value, label, count: counts.get(value) ?? 0 }] : [];
        }).sort((a, b) => (b.count > 0 ? 1 : 0) - (a.count > 0 ? 1 : 0) || a.label.localeCompare(b.label, "az"));
        return facets.length ? [[option.field.id, facets]] : [];
      }));
    },
  };
}
