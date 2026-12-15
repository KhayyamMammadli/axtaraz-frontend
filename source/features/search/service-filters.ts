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
  choices: [["yes", "Bəli", /\b(?:eve|unvana) gel(?:ir\w*|is\w*|ib|mek|me|ecey\w*)\b/]],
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

// These categories have no form schema yet. Keep their taxonomy selectable even
// without listings, and count only explicit evidence from this category.
const serviceChannel: ServiceField = {
  id: "srv_channel", label: "Xidmət forması", advanced: true,
  choices: [
    ["online", "Onlayn", /\b(?:onlayn|online|distant|uzaqdan)\b(?! (?:odenis|qeydiyyat|novbe))/],
    ["office", "Ofisdə", /\b(?:ofisde|ofisimizde|ofise yaxinlas\w*)\b/],
  ],
};

const specialtyFields: Readonly<Record<string, readonly ServiceField[]>> = {
  "98": [serviceType("Avadanlıq növü", [
    ["climate", "Kondisioner", /\b(?:kondisioner\w*|vrv|vrf)\b/],
    ["ventilation", "Havalandırma", /\b(?:havalandirma|ventilyasiya)\b/],
    ["antenna", "Peyk antenası", /\b(?:peyk anten\w*|krosna\w*)\b/],
    ["heating", "İstilik sistemi", /\b(?:kombi(?:ler|nin|si)?|istilik sistem\w*|isti doseme)\b/],
    ["camera", "Müşahidə kamerası", /\b(?:videomusahide|musahide kamera\w*|tehlukesizlik kamera\w*|cctv)\b/],
    ["gps", "GPS", /\bgps\b/],
  ]), warranty],
  "99": [serviceType("Xidmətin növü", [
    ["bookkeeping", "Mühasibat uçotu", /\b(?:muhasibat(?:liq)?(?: ucotu| xidmet\w*)?|muhasib xidmet\w*)\b/],
    ["tax", "Vergi və bəyannamə", /\b(?:vergi\w*|beyanname\w*)\b/],
    ["payroll", "Əməkhaqqı hesablanması", /\b(?:emek ?haqq\w*|maas\w*) hesablan\w*\b/],
    ["hr", "Kadr uçotu", /\bkadr(?:lar)? (?:ucot\w*|isler\w*|xidmet\w*|uzre|sened\w*)\b/],
    ["accounting-software", "1C xidmətləri", /\b1[cс]\b/],
  ]), serviceChannel],
  "100": [serviceType("Xidmətin növü", [
    ["host", "Aparıcı və tamada", /\b(?:aparici(?:liq)?|tamada\w*)\b/],
    ["dj", "DJ", /\b(?:dj|dicey)\b/],
    ["music", "Canlı musiqi", /\b(?:canli musiqi\w*|musiqici\w*|mugenni\w*|musiqi qrupu)\b/],
    ["entertainment", "Animator və şou", /\b(?:animator\w*|kloun\w*|sehrbaz\w*|kopuk sou\w*)\b/],
    ["decor", "Dekor və bəzək", /\b(?:dekor\w*|bezedil\w*|sar bezey\w*)\b/],
    ["planning", "Tədbir təşkili", /\b(?:tedbir\w*|toy\w*|nisan\w*) (?:teskil\w*|planlasdir\w*)\b/],
  ]), {
    id: "srv_event", label: "Tədbir", choices: [
      ["wedding", "Toy və nişan", /\b(?:toy|toylar|nisan|xina)(?:a|da|lar)?\b/],
      ["birthday", "Ad günü", /\bad gunu\w*\b/],
      ["corporate", "Korporativ", /\bkorporativ\b/],
    ],
  }],
  "101": [serviceType("Xidmətin növü", [
    ["buffet", "Keyterinq və banket", /\b(?:banket\w*|furset(?:ler|i)?|keyterinq|catering)\b/],
    ["meals", "Yemək sifarişi", /\b(?:ev yemek\w*|yemek sifaris\w*|hazir yemek\w*|yemeklerin hazirlan\w*)\b/],
    ["desserts", "Tort və şirniyyat", /\b(?:tort(?:lar|u)?|sirniyyat\w*|paxlava\w*)\b/],
    ["chef", "Aşpaz və kababçı", /\b(?:aspaz\w*|kababci\w*)\b/],
    ["office-meals", "Ofis yeməkləri", /\b(?:ofis\w* (?:ucun )?yemek\w*|biznes lanc|business lunch)\b/],
  ]), delivery],
  "103": [serviceType("Xidmətin növü", [
    ["hair", "Saç və bərbər", /\b(?:berber\w*|sac (?:ustasi|kesim\w*|duzum\w*|boya\w*|qirx\w*))\b/],
    ["nails", "Manikür və pedikür", /\b(?:manikur\w*|pedikur\w*|dirnaq qaynag\w*)\b/],
    ["makeup", "Makiyaj", /\b(?:makiyaj\w*|vizajist\w*|make ?up)\b/],
    ["lashes", "Qaş və kirpik", /\b(?:qas|kirpik)\w* (?:korreksiya\w*|laminasiya\w*|qaynag\w*|uzadilm\w*|ustasi)\b/],
    ["cosmetology", "Kosmetologiya", /\bkosmetolo[gq]\w*\b/],
    ["massage", "Masaj", /\bmasaj\w*\b/],
  ]), onsite],
  "104": [serviceType("Qulluq növü", [
    ["child", "Uşaq baxımı", /\b(?:daye\w*|usa[qg]\w* (?:baxic\w*|baxim\w*|qulluq))\b/],
    ["elderly", "Yaşlılara qulluq", /\b(?:yasli\w*|ahill?er\w*|qoca\w*) (?:insan\w* |sexs\w* )?(?:baxic\w*|baxim\w*|qulluq)\b/],
    ["patient", "Xəstə baxımı", /\bxeste\w* (?:baxic\w*|baxim\w*|qulluq)\b/],
  ]), {
    id: "srv_schedule", label: "İş rejimi", choices: [
      ["hourly", "Saatlıq", /\bsaatliq\b/],
      ["day", "Gündüz", /\bgunduz(?:ler)?\b/],
      ["night", "Gecə", /\bgece(?:ler)?\b/],
      ["live-in", "Qalmaqla", /\b(?:yatili|qalmaqla)\b/],
    ],
  }],
  "105": [serviceType("Xidmətin növü", [
    ["nurse", "Tibb bacısı", /\btibb bacisi\w*\b/],
    ["dentistry", "Stomatologiya", /\b(?:stomatolo[gq]\w*|dis hekimi\w*)\b/],
    ["psychology", "Psixoloq", /\bpsixolo(?:q\w*|giya|ji meslehet\w*)\b/],
    ["rehabilitation", "Reabilitasiya", /\b(?:reabilitasiya\w*|fizioterap\w*)\b/],
    ["doctor", "Həkim konsultasiyası", /\bhekim (?:meslehet\w*|konsultasiya\w*|qebul\w*|muayine\w*)\b/],
  ]), onsite],
  "108": [serviceType("Sığorta növü", [
    ["motor", "Avtomobil", /\b(?:avto|avtomobil\w*|neqliyyat vasit\w*) (?:icbari )?sigorta\w*\b|\b(?:avtosigorta\w*|kasko|casco|icbari avto\w*)\b/],
    ["property", "Əmlak", /\b(?:emlak\w*|menzil\w*|ev(?:lerin|in)?|dasinmaz emlak\w*) (?:icbari )?sigorta\w*\b/],
    ["travel", "Səyahət", /\b(?:seyahet|sefer|turist) sigorta\w*\b/],
    ["health", "Tibbi", /\b(?:tibbi|saglamliq) sigorta\w*\b/],
    ["life", "Həyat", /\bheyat sigorta\w*\b/],
  ]), {
    id: "srv_cover", label: "Sığorta forması", choices: [
      ["mandatory", "İcbari", /\bicbari\b/],
      ["voluntary", "Könüllü", /\bkonullu\b/],
    ],
  }, serviceChannel],
  "110": [serviceType("Xidmətin növü", [
    ["tailoring", "Tikiş və dərzi", /\b(?:derzi\w*|paltar tikis\w*|geyim temir\w*)\b/],
    ["handmade", "Sifarişlə əl işləri", /\b(?:el isleri\w*|sifarisle (?:portret\w*|toxunma\w*|suvenir\w*|buket\w*))\b/],
    ["ceremonies", "Mərasim xidmətləri", /\b(?:merasim xidmet\w*|merasim cadir\w*|yas cadir\w*|ritual xidmet\w*)\b/],
    ["travel", "Turizm", /\b(?:turizm\w*|tur paket\w*|seyahet tur\w*)\b/],
    ["locksmith", "Çilingər", /\b(?:cilinger\w*|acar ustasi|seyf ustasi)\b/],
  ])],
};

const fieldsByCategory: Readonly<Record<string, readonly ServiceField[]>> = {
  ...specialtyFields,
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

// A named service in a refusal is not an offer. A negative statement also
// overrides a repeated title, e.g. "Tort sifarişi. Tort sifarişi qəbul edilmir".
function specialtyMatches(field: ServiceField, text: string) {
  const clauses = text.split(/[.!?;,\n]+/);
  const denied = /\b(?:yox(?:dur)?|deyil|olmur|olunmur|edilmir|etmir\w*|verilmir|mumkun deyil|gostermir\w*|qebul etmir\w*|daxil deyil|gelmir\w*|istemirem|lazim deyil)\b/;
  return field.choices
    .filter(([, , evidence]) => evidence?.test(text) && !clauses.some(clause => denied.test(clause) && evidence.test(clause)))
    .map(([value]) => value);
}

export function serviceInventory(filters: SearchFilters, catalog: readonly ListingFieldOption[] = []) {
  const fields = getServiceFilterFields(filters.categoryId);
  const isSpecialty = Boolean(filters.categoryId && Object.hasOwn(specialtyFields, filters.categoryId));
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
    if (isSpecialty) return specialtyMatches(field, text);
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
        const declared = isSpecialty ? option.labels : option.official;
        const valuesToShow = new Set([...counts.keys(), ...declared.keys(), ...option.selected]);
        const facets = [...valuesToShow].flatMap(value => {
          const label = option.labels.get(value);
          return label ? [{ value, label, count: counts.get(value) ?? 0 }] : [];
        }).sort((a, b) => (b.count > 0 ? 1 : 0) - (a.count > 0 ? 1 : 0) || a.label.localeCompare(b.label, "az"));
        return facets.length ? [[option.field.id, facets]] : [];
      }));
    },
  };
}
