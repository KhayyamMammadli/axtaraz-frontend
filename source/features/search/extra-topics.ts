import type { DiscoveryField } from "./discovery-filters";

// The catalog currently has no dedicated attributes for these leaf categories.
// Only match explicit terms in the normalized title/description. An unmentioned
// feature is unknown; it is not counted as a negative response.
function mentioned(pattern: RegExp) {
  return new RegExp(String.raw`(?:${pattern.source})(?!\s+(?:yox(?:dur)?|deyil|olmur|islemir)\b)`);
}

export const extraTopics: DiscoveryField[] = [
  {
    categories: [142], id: "ride_drive", label: "Hərəkət növü", primary: true,
    choices: {
      battery: ["Akkumulyatorlu", mentioned(/\b(?:akk?umulyatorlu|elektrikli|elektromobil|sarjli|akulu)\b/)],
      pedal: ["Pedallı", mentioned(/\b(?:pedalli|pedalla idare)\b/)],
      push: ["İtələmə ilə", mentioned(/\b(?:itelemeli|iteleme ile|ayaqla itelenen|tolokar)\b/)],
    },
  },
  {
    categories: [143], id: "chair_feature", label: "Oturacağın imkanları", primary: true,
    choices: {
      fold: ["Qatlanan", mentioned(/\b(?:qatlanan|qatlanir|yigilan)\b/)],
      tray: ["Çıxarılan masa", mentioned(/\b(?:cixarila bilen|cixarilan|cixan|sokulen) (?:yemek )?(?:masa|tepsi|sini|nimce)\w*\b/)],
      height: ["Hündürlük tənzimlənir", mentioned(/\b(?:hundurluyu|hundurluk) (?:tenzimlenir|tenzimlenen|deyisir)\b/)],
    },
  },
  {
    categories: [145], id: "walker_kind", label: "Yürütəc növü", primary: true,
    choices: {
      seat: ["Oturacaqlı", /\boturacaqli\b/], push: ["İtələməli", /\b(?:itelemeli|iteleme|arxadan itelenen)\b/],
      rocker: ["Yelləncəkli", /\b(?:yellencekli|yellencek funksiyali)\b/],
    },
  },
  {
    categories: [149], id: "carrier_kind", label: "Daşıyıcı növü", primary: true,
    choices: {
      sling: ["Slinq", /\bslin[gq]\w*\b/], kangaroo: ["Kenquru", /\bken[qg]uru\w*\b/],
      hip: ["Bel oturacağı", /\b(?:hip[ -]?seat|bel oturacagi|hipsit)\b/],
      backpack: ["Daşıyıcı çanta", /\b(?:dasiyici canta|dasima cantasi|erqo[ -]?canta|ergo[ -]?canta)\b/],
    },
  },
  {
    categories: [150], id: "playpen_kind", label: "Manej növü", primary: true,
    choices: {
      bed: ["Çarpayı-manej", /\b(?:carpayi|besik|kravat)[ -]mane[jz]|\bmanej[ -](?:carpayi|besik|kravat)/],
      play: ["Oyun maneji", /\b(?:oyun maneji|oyun ucun manej|oyun hasari)\b/],
      folding: ["Qatlanan", mentioned(/\b(?:qatlanan|qatlanir)\b/)],
    },
  },
  {
    categories: [151], id: "playground_kind", label: "Meydança avadanlığı", primary: true,
    choices: {
      slide: ["Sürüşkən", /\b(?:surusken|surusgen|surusdurak|qorka)\w*\b/],
      swing: ["Yelləncək", /\b(?:yellencek|yellencey|yellenceg)\w*\b/],
      complex: ["Oyun kompleksi", /\b(?:oyun kompleksi|oyun meydancasi|oyun seherciyi)\b/],
      sandbox: ["Qum hovuzu", /\b(?:qum hovuzu|qum qutusu|qum meydancasi)\b/],
    },
  },
  {
    categories: [152], id: "child_textile", label: "Tekstil növü", primary: true,
    choices: {
      bedding: ["Yataq dəsti", /\b(?:yataq desti|yorgan[- ]dosek|yataq ortuyu|yataq tekstili|pastel desti)\b/],
      blanket: ["Yorğan və ədyal", /\b(?:yorgan|edyal|pled|battaniye)\w*\b/],
      pillow: ["Yastıq", /\byasti[qg]\w*\b/], towel: ["Dəsmal", /\bdesmal\w*\b/],
      sheet: ["Döşəkağı", /\b(?:dosek ?agi|carsaf)\w*\b/],
    },
  },
  {
    categories: [153], id: "child_misc", label: "Uşaq ləvazimatı", primary: true,
    choices: {
      monitor: ["Uşaq monitoru", /\b(?:usaq monitoru|video[ -]?daye|radio[ -]?daye|baby monitor)\b/],
      mat: ["Oyun xalçası", /\b(?:oyun xalcasi|oyun mati|oyun doseyi)\b/],
      gate: ["Təhlükəsizlik baryeri", /\b(?:qapi|pilleken|tehlukesizlik) (?:baryeri|ceperi|maneesi)\b/],
      bag: ["Ana çantası", /\b(?:ana cantasi|bezi cantasi|usaq bezi cantasi)\b/],
    },
  },
  {
    categories: [154], id: "bird_species", label: "Quş növü", primary: true,
    choices: {
      parrot: ["Tutuquşu", /\b(?:tutu ?qusu|korella|papuqay|papuqai|muhabbet qusu)\w*\b/],
      pigeon: ["Göyərçin", /\b(?:goyercin|goyerchin|kepter)\w*\b/],
      canary: ["Kanareyka", /\b(?:kanareyka|kanarya)\w*\b/],
      chicken: ["Toyuq və xoruz", /\b(?:toyu[qg]\w*|xoruz\w*|bece(?:ler)?|fere(?:ler)?)\b/],
      turkey: ["Hinduşka", /\b(?:hinduska|hind qusu)\w*\b/],
      duck: ["Ördək", /\borde[kg]\w*\b/], quail: ["Bildirçin", /\bbildircin\w*\b/],
      peacock: ["Tovuz quşu", /\btovuz qusu\w*\b/], swan: ["Qu quşu", /\bqu qusu\w*\b/],
    },
  },
  {
    categories: [160], id: "rabbit_breed", label: "Dovşan cinsi", primary: true,
    choices: {
      rex: ["Reks", /\bre(?:ks|x)\b/], angora: ["Anqora", /\ban[qg]ora\b/],
      california: ["Kaliforniya", /\bkaliforniya\b/], flanders: ["Flandr", /\bflandr\w*\b/],
      newzealand: ["Yeni Zelandiya", /\byeni zelandiya\b/],
    },
  },
  {
    categories: [161], id: "rodent_species", label: "Gəmirici növü", primary: true,
    choices: {
      hamster: ["Xomyak", /\b(?:xomyak|hamster)\w*\b/], guinea: ["Dəniz donuzu", /\bdeniz donuzu\w*\b/],
      chinchilla: ["Şinşilla", /\b(?:sinsilla|cincilla|chinchilla)\w*\b/], mouse: ["Siçan", /\bsican\w*\b/],
    },
  },
  {
    categories: [162], id: "horse_breed", label: "At cinsi", primary: true,
    choices: {
      karabakh: ["Qarabağ", /\bqarabag (?:ati|cinsi|dayi|madyan|aygiri)\b/],
      dilbaz: ["Dilbaz", /\bdilbaz\b/], arabian: ["Ərəb", /\bereb (?:ati|cinsi|dayi|aygiri)\b/],
      akhal: ["Axaltəkə", /\b(?:axal|ahal)[ -]?teke\b/], thoroughbred: ["İngilis", /\bingilis (?:ati|cinsi|dayi|aygiri)\b/],
    },
  },
  {
    categories: [163], id: "turtle_type", label: "Tısbağa növü", primary: true,
    choices: {
      aquatic: ["Su tısbağası", /\b(?:su|akvarium) tisbaga\w*\b/],
      land: ["Quru tısbağası", /\b(?:quru|torpaq) tisbaga\w*\b/],
      red: ["Qırmızıqulaq", /\bqirmizi[ -]?qulaq\w*\b/],
    },
  },
  {
    categories: [164], id: "other_pet", label: "Heyvan növü", primary: true,
    choices: {
      ferret: ["Ferret", /\bferret\w*\b/], hedgehog: ["Kirpi", /\bkirpi(?:ler|si)?\b/],
      snail: ["İlbiz", /\b(?:ilbiz|axatina)\w*\b/], gecko: ["Gekkon", /\bgekk?on\w*\b/],
    },
  },
];
