import { slotLabels } from "./service-slots";
import { AD_TYPES } from "@/features/listings/ad-types";
import type { Listing } from "@/features/listings/data";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import type { SearchFilters } from "./api";
import { declaredDelivery, describedDelivery } from "./listing-delivery";

export const SERVICES_CATEGORY = "4";
export const SERVICE_TYPE_FIELD = "srv_type";
export const OTHER_SERVICES_CATEGORY = "110";

// The three catalogue shortcuts under “Digər” are already service types.
// Present one multi-select and keep the shortcut URL usable as a deep link.
export function mergeServiceTopics(filters: SearchFilters): SearchFilters {
  if (filters.categoryId !== OTHER_SERVICES_CATEGORY || !filters.attrs?.dx_topic?.length) return filters;
  const { dx_topic, ...attrs } = filters.attrs;
  attrs.srv_type = [...new Set([...(attrs.srv_type ?? []), ...dx_topic])];
  return { ...filters, attrs };
}

type ServiceListing = Pick<Listing, "title" | "description" | "formFieldValues" | "adType" | "serviceSlots">;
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

// Keep editorial choices available even if the current result page lacks examples.
// Indexed form choices and appointment slots must come from the listing data.
export function serviceChoices(field: ServiceField, observed: readonly ServiceOption[] = []) {
  const options = new Map(observed.map(option => [option.value, option.label]));
  if (field.native === undefined && field.id !== "srv_slot") {
    for (const [value, label] of field.choices) if (!options.has(value)) options.set(value, label);
  }
  return options;
}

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
    ["smoke", "Duman şousu", /\b(?:dumanli sou\w*|duman sou\w*|agir duman)\b/],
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
    ["tattoo", "Tatu və pirsinq", /\b(?:tatu|tattoo|pirsinq|piercing)\b/],
    ["permanent", "Permanent makiyaj", /\bpermanent makiyaj\w*\b/],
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
  [OTHER_SERVICES_CATEGORY]: [serviceType("Xidmətin növü", [
    ["tailoring", "Tikiş və dərzi", /\b(?:derzi\w*|paltar tikis\w*|geyim temir\w*)\b/],
    ["handmade", "Sifarişlə əl işləri", /\b(?:el is(?:leri|i)\w*|sifarisle (?:portret\w*|toxunma\w*|suvenir\w*|buket\w*))\b/],
    ["ceremonies", "Mərasim xidmətləri", /\b(?:merasim xidmet\w*|merasim cadir\w*|yas cadir\w*|ritual xidmet\w*)\b/],
    ["travel", "Turizm", /\b(?:turizm\w*|tur paket\w*|seyahet tur\w*)\b/],
    ["locksmith", "Çilingər", /\b(?:cilinger\w*|acar ustasi|seyf ustasi)\b/],
  ])],
};

// A shared verb applies to both objects, e.g. “ofis və mənzillərin təmizlənməsi”.
function cleaningPair(first: RegExp, second: RegExp, action: RegExp) {
  const object = (noun: RegExp) => "(?:" + noun.source + ")(?:ler|lar)?(?:in|nin|i|ni|inde)?";
  return new RegExp('\\b' + object(first) + '(?: ve ' + object(second) + ')? (?:' + action.source + ')\\w*\\b');
}
const home = /menzil|ev/;
const office = /ofis/;
const carpet = /xalca/;
const upholstery = /yumsaq mebel|divan/;
const cleaning = /temizli|temizle/;
const washing = /yum|yuy|temizl/;

const fieldsByCategory: Readonly<Record<string, readonly ServiceField[]>> = {
  ...specialtyFields,
  "32": [condition, delivery],
  "85": [
    serviceType("Avadanlıq kateqoriyası", [
      ["4039", "Restoran üçün", /\b(?:restoran|kafe)\w*\s+(?:ve\s+(?:restoran|kafe)\w*\s+)?ucun\b/],
      ["38738", "Soyuducu avadanlıq", /\bsoyuducu\s+(?:vitrin|avadanli[qg])\w*\b/],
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
    serviceType("Xidmətin növü", [["7639", "Təmir xidmətləri", /\b(?:menzil|ofis|ev)\w*\s+(?:ve\s+ofis\w*\s+)?temir\w*\b|\b(?:kosmetik|kapital)\s+temir(?:i|ler\w*)?\b/]], 88),
    { id: "srv_renovation", label: "Təmirin miqyası", choices: [
      ["cosmetic", "Kosmetik", /\bkosmetik\s+(?:ve\s+kapital\s+)?temir(?:i|ler\w*)?\b/],
      ["capital", "Kapital", /\bkapital\s+temir(?:i|ler\w*)?\b/],
    ] },
  ],
  "88": [
    serviceType("Xidmətin növü", [["34942", "Məişət texnikalarının təmiri", /\b(?:paltaryuyan|soyuducu|meiset\s+texnika)\w*\b/]], 89),
    { id: "srv_equipment", label: "Təmir olunan cihaz", choices: [
      ["climate", "Kondisioner", /\bkondisioner\w*\b/],
      ["boiler", "Kombi", /\bkombi(?:nin|ler\w*|si)?\b/],
      ["water-heater", "Su qızdırıcısı", /\b(?:su qizdirici\w*|pitiminutka\w*)\b/],
      ["phone", "Telefon və planşet", /\b(?:telefon\w*|planset\w*|smartfon\w*) (?:ekran\w* |plata\w* )?temir\w*\b/],
      ["computer", "Noutbuk və kompüter", /\b(?:noutbuk\w*|komp(?:y)?uter\w*|laptop\w*)\b/],
      ["tv", "Televizor", /\b(?:televizor\w*|tv temir\w*)\b/],
      ["printer", "Printer", /\bprinter\w*\b/],
      ["console", "Oyun konsolu", /\b(?:oyun konsol\w*|playstation|xbox)\b/],
      ["oven", "Plitə və soba", /\b(?:metbex plite\w*|soba\w*)\b/],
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
  "90": [serviceType("Avadanlıq növü", [
    ["construction", "Tikinti avadanlığı", /\btikinti\s+avadanli[qg]\w*\b/],
    ["generator", "Generator", /\bgenerator(?:lar|larin|un)?\b/],
    ["sound", "Səs avadanlığı", /\bses (?:aparatura\w*|sistem\w*|avadanli\w*)\b/],
    ["projector", "Proyektor", /\b(?:proyektor\w*|projektor\w*)\b/],
  ]), rentalPeriod],
  "91": [serviceType("Xidmətin növü", [
    ["logo", "Loqo dizaynı", /\b(?:loqo|logo)\b/],
    ["print", "Çap və poliqrafiya", /\b(?:poliqrafiya\w*|vizitka\w* cap\w*|banner\w* cap\w*|cap xidmet\w*)\b/],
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
      ["tutoring", "Repetitor", /\brepetitor\w*\b/],
      ["school", "Məktəbəqədər və ibtidai hazırlıq", /\b(?:mektebeqeder|mektebe hazirliq|ibtidai sinif\w*)\b/],
      ["languages", "Xarici dillər", /\b(?:xarici dil\w*|(?:ingilis|alman|rus|fransiz|ispan|italyan|cin|koreya|turk) dili)\b/],
      ["computers", "Kompüter kursları", /\b(?:komputer|kompyuter|ofis proqramlari) (?:kurs\w*|ders\w*|telim\w*)\b/],
      ["driving", "Sürücülük kursları", /\b(?:suruculuk (?:kurs\w*|ders\w*|mekteb\w*)|avtomobil idareetme ders\w*)\b/],
      ["accounting", "Mühasibat və 1C", /\b(?:muhasibat\w*|1[cс]) (?:kurs\w*|telim\w*|ders\w*)\b/],
      ["beauty", "Gözəllik kursları", /\b(?:gozellik|berberlik|vizaj|manikur|sac ustasi) (?:kurs\w*|telim\w*|ders\w*)\b/],
      ["projects", "Layihə idarəetməsi", /\b(?:layihe(?:lerin|nin)? (?:idareetme\w*|idarecili\w*|idare edilmesi)|project management|pmp)\b/],
      ["certification", "Peşəkar sertifikata hazırlıq", /\b(?:sertifikat\w* (?:ucun |uzre )?hazirliq|(?:pmp|pgmp|pfmp|pmi[- ](?:acp|sp|pba)|psm i{1,3}|pspo i{1,3}|itil(?: \d)? foundation)®? (?:hazirliq\w*|imtahan\w*))\b/],
    ]),
    { id: "srv_format", label: "Dərsin formatı", choices: [
      ["group", "Qrup dərsi", /\b(?:qruplar|qrup(?: ve ferdi)?\s+ders\w*|qrup(?:la|da) (?:tedris|mesgele\w*))\b/],
      ["individual", "Fərdi dərs", /\b(?:ferdi (?:ve qrup )?(?:ders\w*|hazirliq|tedris|mesgele\w*|telim\w*)|tekbetek ders\w*)\b/],
    ] },
    { id: "srv_channel", label: "Dərsin keçirilməsi", advanced: true, choices: [
      ["online", "Onlayn", /\b(?:onlayn|online|distant|uzaqdan)\b(?! (?:odenis|qeydiyyat|novbe|muraciet|sifaris))/],
      ["onsite", "Əyani", /\beyani\b(?! vesait)/],
    ] },
  ],
  "95": [serviceType("Xidmətin növü", [
    ["restoration", "Mebel bərpası", /\bmebel\w* [^.,;]{0,58}\bberpa\w*\b/],
    ["assembly", "Mebel yığılması", /\bmebel\s+yigilma\w*\b/],
    ["repair", "Mebel təmiri", /\bmebel\s+(?:yigilmasi\s+ve\s+)?temir\w*\b/],
  ]), onsite],
  "96": [serviceType("Xidmətin növü", [], 92)],
  "97": [serviceType("Təmizliyin növü", [
    ["home", "Mənzil təmizliyi", cleaningPair(home, office, cleaning)],
    ["office", "Ofis təmizliyi", cleaningPair(office, home, cleaning)],
    ["carpet", "Xalça yuma", cleaningPair(carpet, upholstery, washing)],
    ["sofa", "Yumşaq mebel təmizliyi", cleaningPair(upholstery, carpet, washing)],
    ["disinfection", "Dezinfeksiya və dezinseksiya", /\b(?:dezinfeksiya\w*|dezinseksiya\w*)\b/],
    ["dry", "Quru təmizləmə", /\b(?:quru temizle\w*|kimyevi temizle\w*|dry cleaning)\b/],
    ["post-renovation", "Təmirdən sonra təmizlik", /\b(?:temirden sonra|temir sonrasi) temizl\w*\b/],
  ])],
  "102": [serviceType("Çəkiliş növü", [
    ["drone", "Dron çəkilişi", /\bdron(?:la|e)? (?:cekilis\w*|production)\b/],
    ["photo", "Foto çəkilişi", /\bfoto(?:qraf|\s+cekilis)\w*\b|\bfoto\s*\+\s*video\b/],
    ["video", "Video çəkilişi", /\bvideo\s+cekilis\w*\b|\bfoto\s*\+\s*video\b/],
  ])],
  "106": [serviceType("Hüquqi xidmətin növü", [
    ["consultation", "Hüquqi məsləhət", /\bhuquqi\s+meslehet\w*\b/],
    ["inheritance", "Vərəsəlik", /\bvereselik\w*\b/],
    ["family", "Ailə hüququ", /\b(?:aile huququ|aliment\w*|ovladliga gotur\w*)\b/],
    ["disputes", "Əmlak mübahisələri", /\b(?:emlak|menzil|torpaq) mubahise\w*\b/],
    ["court", "Məhkəmə təmsilçiliyi", /\bmehkeme\s+temsilcili\w*\b/],
  ])],
  "107": [
    serviceType("Tərcümənin növü", [
      ["simultaneous", "Sinxron", /\bsinxron (?:ve ardicil )?tercume\w*\b/],
      ["consecutive", "Ardıcıl", /\bardicil (?:ve sinxron )?tercume\w*\b/],
      ["editing", "Redaktə və korrektura", /\b(?:korrektura\w*|metn\w* redakte\w*)\b/],
      ["written", "Yazılı", /\byazili\s+(?:ve\s+sifahi\s+)?tercume\w*\b/],
      ["oral", "Şifahi", /\b(?:sifahi|sinxron|ardicil)\s+tercume\w*\b/],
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
  if (!categoryId || !Object.hasOwn(fieldsByCategory, categoryId)) return [];
  return [...fieldsByCategory[categoryId], { id: "srv_slot", label: "Boş tarix və saat", choices: [], offersOnly: true }];
}

// Search and the description helper share one vocabulary. A missing API
// field never receives a made-up numeric ID. Catering has no delivery field.
function usesDescription(categoryId: string | undefined, field: ServiceField) {
  return field.id !== "srv_slot" && (field.native === undefined || (categoryId === "101" && field.native === 9));
}

export function serviceEditorFields(categoryId?: string) {
  return getServiceFilterFields(categoryId).filter(field => usesDescription(categoryId, field)).map(field => ({
    id: field.id, label: field.label, offersOnly: field.offersOnly,
    choices: Object.fromEntries(field.choices.map(([id, label]) => [id, label])),
  }));
}

export function isServiceFilterValue(field: ServiceField, value: string) {
  if (field.id === "srv_slot") return /^\d{13}-\d{13}$/.test(value) && value.slice(0, 13) < value.slice(14);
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
  const denied = /\b(?:yox(?:dur)?|deyil|olmur|olunmur|edilmir|etmir\w*|verilmir|mumkun deyil|gostermir\w*|gosterilmir|qebul etmir\w*|daxil deyil|gelmir\w*|istemirem|lazim deyil|yuyulmur|yumuruq|temizlenmir|temizlemirik)\b/;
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
    const disabled = new Set(native?.options.filter(option => option.disabled).map(option => option.index));
    const labels = new Map(field.choices.filter(([id]) => !disabled.has(id)).map(([value, label]) => [value, label]));
    official.forEach((label, value) => labels.set(value, label));
    const selected = filters.attrs?.[field.id] ?? [];
    // A shared link may outlive a temporary form outage. Only reuse its exact
    // field IDs, never resurrect a choice that the published form disabled.
    const saved = new Map<string, string>();
    if (!native && field.native !== undefined && field.id === SERVICE_TYPE_FIELD) {
      selected.forEach((value, index) => {
        if (/^\d{1,8}$/.test(value) && !labels.has(value)) {
          saved.set(value, selected.length === 1 ? "Əvvəlki seçim" : `Əvvəlki seçim ${index + 1}`);
        }
      });
    }
    const entries = usesDescription(filters.categoryId, field)
      ? new Map(field.choices.map(([id, label]) => [normalize(field.label + ": " + label), id]))
      : undefined;
    const declared = (isSpecialty && field.id !== "srv_slot") || native?.type === "checkbox" ? labels : official;
    return { field, labels, declared, selected, saved, entries, disabled };
  });

  function values(item: ServiceListing, option: (typeof available)[number]) {
    const { field, labels } = option;
    if (field.offersOnly && item.adType && item.adType !== AD_TYPES.OFFER) return [];
    if (field.id === "srv_slot") {
      const slots = slotLabels(item.serviceSlots, Date.now());
      slots.forEach((label, id) => labels.set(id, label));
      return [...slots.keys()];
    }
    const raw = field.native !== undefined ? item.formFieldValues?.[field.native]?.toString().trim() : undefined;
    if (!raw && option.entries && item.description?.includes(":")) {
      const lines = item.description.split(/[,;\n.]+/).map(line => option.entries?.get(normalize(line)));
      const exact = lines.filter((value): value is string => value !== undefined);
      if (exact.length) return [...new Set(exact)];
    }
    if (field.native === 9) {
      const value = raw ? declaredDelivery(raw) : describedDelivery(item.title, item.description ?? "");
      return value === undefined ? [] : [value ? "1" : "0"];
    }
    if (raw) {
      if (option.saved.has(raw)) return [raw];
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
    if (isSpecialty || field.id === "srv_equipment" || field.id === SERVICE_TYPE_FIELD || field.id === "srv_certification" || filters.categoryId === "94") {
      return specialtyMatches(field, text).filter(value => !option.disabled.has(value));
    }
    const matches = field.choices.filter(([, , pattern]) => pattern?.test(text)).map(([value]) => value);
    if (field.native === 8 && matches.length !== 1) return [];
    return matches;
  }

  return {
    hasSelected: available.some(({ selected }) => selected.length > 0),
    matches: (item: ServiceListing) => available.every(option => !option.selected.length || values(item, option).some(value => option.selected.includes(value))),
    options(items: readonly ServiceListing[]): ServiceFilterOptions {
      return Object.fromEntries(available.flatMap(option => {
        if (option.field.id === "srv_slot") option.labels.clear();
        const counts = new Map<string, number>();
        for (const item of items) {
          for (const value of values(item, option)) counts.set(value, (counts.get(value) ?? 0) + 1);
        }
        if (option.field.id === "srv_slot") {
          for (const value of option.selected) {
            if (!option.labels.has(value)) option.labels.set(value, "Vaxt artıq əlçatan deyil");
          }
        }
        const valuesToShow = new Set([...counts.keys(), ...option.declared.keys(), ...option.selected]);
        const facets = [...valuesToShow].flatMap(value => {
          const label = option.labels.get(value) ?? option.saved.get(value);
          return label ? [{ value, label, count: counts.get(value) ?? 0 }] : [];
        }).sort((a, b) => (b.count > 0 ? 1 : 0) - (a.count > 0 ? 1 : 0) || a.label.localeCompare(b.label, "az"));
        if (option.field.id === "srv_slot") facets.sort((a, b) => a.value.localeCompare(b.value));
        return facets.length ? [[option.field.id, facets]] : [];
      }));
    },
  };
}
