import type { DiscoveryField } from "./discovery-filters";

type Choices = NonNullable<DiscoveryField["choices"]>;

// These options supplement the structured fields. In particular, the seller's
// account type does not establish ownership, and an unspecified deed is not a title.
const documents: Choices = {
  contract: ["Müqavilə", /\b(?:mtk )?muqavile(?:si|li| ile)?\b(?! (?:yox|olma|baglanacaq))/],
  technical: ["Texniki pasport", /\b(?:texniki pasport|texpasport)(?:u|lu)?\b(?! (?:yox|olma))/],
  municipal: ["Bələdiyyə sənədi", /\bbelediyye(?:nin)? (?:sened|qerar|serencam)\w*\b(?! (?:yox|olma))/],
};

const extraUtilities: Choices = {
  sewer: ["Kanalizasiya", /\bkanalizasiya(?:si|li)?\b(?!(?: xetti)? (?:yox|olma|yaxin|kecir|qosulmayib|cekilmeyib))/],
  none: ["Xətlər qoşulmayıb", /\b(?:kommunal xetler|kommunikasiyalar|hec bir xett) (?:hele )?(?:yoxdur|yoxdu|yox|qosulmayib|cekilmeyib)\b/],
};

const utilities: Choices = {
  ...extraUtilities,
  gas: ["Qaz", /\bqaz(?:i|la)?\b(?!(?: xetti)? (?:yox|olma|yaxin|kecir|qosulmayib|cekilmeyib|balonu))/],
  water: ["Su", /\bsu(?:yu)?\b(?!(?: xetti)? (?:yox|olma|yaxin|kecir|qosulmayib|cekilmeyib|ceni))/],
  electricity: ["İşıq", /\b(?:isiq|isigi|elektrik)\b(?!(?: xetti| enerjisi)? (?:yox|olma|yaxin|kecir|qosulmayib|cekilmeyib))/],
};

// Require an axis label. An area in m² or an unlabeled pair of dimensions
// cannot reliably tell a driver how wide the garage is.
function garageDimension(id: string, label: string, axis: string): DiscoveryField {
  return {
    categories: [83], id, label, unit: "m",
    measure: new RegExp("\\b(?:" + axis + ")\\s*[:=-]?\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:metr|m)\\b"),
  };
}

export const propertyExtras: DiscoveryField[] = [
  {
    categories: [57], id: "steering", label: "Sükan",
    choices: {
      left: ["Sol", /\b(?:sol sukan(?:li|dir)?|sukan(?:i)?\s*[:–-]?\s*sol(?:da|dadir| terefde)?)\b/],
      right: ["Sağ", /\b(?:sag sukan(?:li|dir)?|sukan(?:i)?\s*[:–-]?\s*sag(?:da|dadir| terefde)?)\b/],
    },
  },
  {
    categories: [57], id: "car_availability", label: "Mövcudluq",
    choices: {
      available: ["Yerindədir", /\b(?:yerindedir|yerindedi|movcuddur|stokda(?:dir)?|salondadir|masin bakidadir|avtomobil bakidadir)\b(?! (?:deyil|yox))/],
      order: ["Sifarişlə", /\bsifaris(?:le| ile| esasinda)\b(?! (?:deyil|yox))/],
      transit: ["Yoldadır", /\b(?:yoldadir|yoldadi|yuklenib gelir|olkeye gelir)\b/],
    },
  },
  {
    categories: [79, 80, 81, 82, 83], id: "property_publisher", label: "Elanı yerləşdirən",
    choices: {
      owner: ["Mülkiyyətçi", /\b(?:mulkiyyetci(?:yem|den)?|sahibinden|ev sahibi(?:yem|nden)|oz evim\w*|oz menzilim\w*|oz torpagim\w*|sahibi menem|sahibiyem)\b(?! (?:deyil|axtar|ile))/],
      agent: ["Vasitəçi", /\b(?:maklerem|vasiteciyem|emlak agentliyi|dasinmaz emlak sirketi|(?:makler|vasiteci)(?=[.,;]|$)|(?:makler|vasiteci) (?:xidmeti|komissiyasi|haqqi|terefinden))\b(?! (?:yox|olma))/],
    },
  },
  { categories: [79], id: "apartment_document", label: "Sənədin növü", choices: documents },
  {
    categories: [79], id: "apartment_layout", label: "Planlaşdırma",
    choices: {
      studio: ["Studiya", /\b(?:studiya|studio)(?: tipli| menzil)?\b(?! (?:deyil|yox))/],
    },
  },
  {
    categories: [79], id: "apartment_finish", label: "Təmir mərhələsi",
    choices: {
      plaster: ["Suvaqlı (podmayak)", /\b(?:pod[ -]?mayak|suvaqli|suvaq merhelesinde)\b(?! (?:deyil|yox))/],
      fresh: ["Yeni təmirli", /\b(?:yeni temirli|yenice temir olunub|temirden yeni cixib)\b/],
    },
  },
  {
    categories: [79], id: "apartment_amenities", label: "Mənzilin şəraiti",
    choices: {
      heating: ["Kombi", /\bkombi(?:si|li)?\b(?!(?: sistemi)? (?:yox|olma|qurasdirilmayib))/],
      cooling: ["Kondisioner", /\bkondisioner(?:i|li)?\b(?! (?:yox|olma|qurasdirilmayib))/],
      floor: ["İsti döşəmə", /\b(?:isti (?:doseme|pol)|doseme alti istilik)\b(?! (?:yox|olma))/],
      internet: ["İnternet", /\b(?:internet|wi[ -]?fi)i?\b(?!(?: xetti)? (?:yox|olma|qosulmayib|cekilmeyib))/],
    },
  },
  {
    categories: [80], id: "house_floors", label: "Evin mərtəbə sayı", integer: true,
    measure: /\b(?:mertebe(?:lerin)? sayi\s*[:=-]?\s*|(?=\d{1,2}[ -]?mertebe(?:li|dir)\b))(\d{1,2})(?!\d|-(?:ci|cu|inci))/,
  },
  {
    categories: [80], id: "house_connections", label: "Digər kommunal imkanlar",
    choices: {
      ...extraUtilities,
      artesian: ["Artezian quyusu", /\b(?:sub)?artezian\b(?!(?: quyusu)? (?:yox|olma))/],
      well: ["Quyu suyu", /\b(?:quyu suyu|su quyusu)\b(?! (?:yox|olma))/],
      phone: ["Telefon xətti", /\b(?:telefon xetti|ev telefonu)\b(?! (?:yox|olma|cekilmeyib))/],
    },
  },
  {
    categories: [81], id: "land_use", label: "Təyinat", primary: true,
    choices: {
      building: ["Tikinti", /\b(?:ferdi yasayis|yasayis menteqeleri|(?:ev )?tikinti(?:si)? (?:ucun|teyinatli|meqsedli))\b/],
      agriculture: ["Kənd təsərrüfatı", /\b(?:kend teserrufati|ekin (?:sahesi|ucun|teyinatli)|otlaq teyinatli)\b/],
      business: ["Biznes", /\b(?:(?:biznes|obyekt|kommersiya|sahibkarliq) (?:ucun|teyinatli|meqsedli)|qeyri-yasayis teyinatli)\b/],
    },
  },
  {
    categories: [81], id: "land_transaction", label: "Əməliyyat", primary: true,
    choices: {
      sale: ["Satış", /\b(?:satilir|satisda(?:dir)?|satiram|aliram|almaq isteyirem|satis ucun)\b/],
      rent: ["Kirayə", /\b(?:kiraye|icare)(?:ye|de|lik)?\b(?! (?:deyil|verilmir))/],
    },
  },
  { categories: [81, 83], id: "utility_lines", label: "Kommunal xətlər", choices: utilities },
  garageDimension("garage_width", "En", "en|eni|genisliyi"),
  garageDimension("garage_length", "Uzunluq", "uzunluq|uzunlugu"),
  garageDimension("garage_height", "Hündürlük", "hundurluk|hundurluyu"),
  {
    categories: [83], id: "garage_material", label: "Tikinti materialı",
    choices: {
      concrete: ["Beton", /\b(?:demir[ -]?)?beton(?:dan)?\b/],
      stone: ["Daş", /\b(?:das(?:dan)?|kubik)(?: qaraj| tikili|dan tikilib|dan horulub)\b/],
      metal: ["Metal", /\b(?:metal|demir)(?:dan|den| qaraj| konstruksiya)\b/],
      slate: ["Şifer", /\bsifer(?:li|den)?\b/],
    },
  },
  {
    categories: [83], id: "garage_document", label: "Sənədin növü",
    choices: {
      deed: ["Çıxarış", /\b(?:kupca|cixaris)(?:si|i|li)?\b(?! (?:yox|olma|alinmayib))/],
      ...documents,
    },
  },
];
