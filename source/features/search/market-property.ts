import type { DiscoveryField } from "./discovery-filters";

// A country of origin or a seller's address alone is not evidence of the intended sales market.
function factoryMarket(country: string) {
  const name = "(?:" + country + ")";
  return new RegExp("\\b(?:" + name + " (?:bazari(?:na|dir| ucun)?|ucun yigilib|versiyasi)|(?:yigildigi bazar|bazar)\\s*[:–-]\\s*" + name + ")\\b(?! (?:ucun )?(?:deyil|yox))");
}

export const marketProperty: DiscoveryField[] = [
  {
    categories: [3, 31, 79, 80, 81, 82, 83], id: "property_financing", label: "Maliyyələşmə",
    choices: {
      mortgage: ["İpoteka", /\b(?:ipoteka(?:ya)? (?:var|mumkundur|mumkun|yararli\w*|uygun\w*|kecerli\w*)|ipoteka ile (?:satilir|almaq olar))\b(?! (?:deyil|yox|olma))/],
      credit: ["Kredit", /\b(?<!daxili )kredit(?:le satilir| (?:var|mumkundur|verilir))\b(?! (?:deyil|yox))/],
      internal: ["Daxili kredit", /\bdaxili kredit(?:le satilir| (?:var|mumkundur|mumkun|verilir|ile satilir))\b(?! (?:deyil|yox|olma))/],
    },
  },
  {
    categories: [79, 80, 81, 82, 83], id: "property_terms", label: "Satış şərtləri",
    choices: {
      barter: ["Barter mümkündür", /\b(?:barter (?:var|olur|mumkundur|mumkun|edilir)|bartere baxilir)\b(?! (?:deyil|yox))/],
      direct: ["Vasitəçi müraciət etməsin", /\b(?:makler|rieltor|vasiteci)(?:ler|lar)? (?:narahat etmesin|muraciet etmesin|zeng etmesin)\w*\b/],
    },
  },
  {
    categories: [79, 82, 83], id: "complex", label: "Yerləşdiyi bina",
    choices: { complex: ["Yaşayış kompleksi", /\byasayis kompleks(?:i|inde|inden|inin)\b(?! (?:deyil|yox))/] },
  },
  {
    categories: [57], id: "factory_market", label: "Hansı bazar üçün yığılıb",
    choices: {
      eu: ["Avropa", factoryMarket("avropa|eu")], us: ["Amerika", factoryMarket("amerika|abs|usa")],
      cn: ["Çin", factoryMarket("cin")], jp: ["Yaponiya", factoryMarket("yaponiya|yapon")],
      kr: ["Koreya", factoryMarket("koreya|cenubi koreya")], gulf: ["Körfəz ölkələri", factoryMarket("korfez|ereb|dubay|gcc")],
      ru: ["Rusiya", factoryMarket("rusiya")], az: ["Azərbaycan", factoryMarket("azerbaycan")],
    },
  },
  {
    categories: [57, 58, 59, 61, 62, 64], id: "engine_hp", label: "Mühərrikin gücü", unit: "a.g.", integer: true,
    measure: /\b([1-9]\d{0,3})\s*(?:a\.?\s*g\.?|at gucu|hp)\b/,
  },
  {
    categories: [57, 61, 63], id: "passenger_count", label: "Yerlərin sayı", integer: true,
    measure: /\b([1-9]\d?)\s*(?:yerlik|oturacaq(?:li)?|neferlik)\b/,
  },
  {
    categories: [57], id: "car_roadworthiness", label: "İşlək vəziyyəti",
    choices: {
      broken: ["Təmir tələb edir", /\b(?:islek veziyyetde deyil|temir teleb edir|isle[kq] deyil|muherrik islemir)\b/],
      salvage: ["Ehtiyat hissələri üçün", /\b(?:ehtiyat hisseleri ucun|hisselere sokulur|zapcast ucun)\b/],
    },
  },
  {
    categories: [1, 29], id: "transport_class", label: "Nəqliyyat vasitəsi",
    choices: {
      car: ["Minik avtomobili", /\b(?:minik avtomobili|sedan|hetcbek|suv|krosover)\b/],
      moto: ["Motosiklet və moped", /\b(?:motosiklet|moped|skuter)\w*\b/],
      truck: ["Yük maşını", /\b(?:yuk masini|ozubosaldan|furqon)\w*\b/],
      bus: ["Avtobus", /\b(?:avtobus|mikroavtobus)\w*\b/],
      farm: ["Aqrotexnika", /\b(?:traktor|kombayn|motoblok|kultivator)\w*\b/],
      water: ["Su nəqliyyatı", /\b(?:qayiq|kater|yaxta|hidrosikl)\w*\b/],
      heavy: ["Tikinti texnikası", /\b(?:ekskavator|buldozer|avtokran|qreyder)\w*\b/],
    },
  },
  {
    categories: [14, 42], id: "spares_kind", label: "Məhsul növü",
    choices: {
      tyres: ["Şinlər və disklər", /\b(?:sin|teker|lastik|(?<!eylec )(?<!tormoz )disk)(?:ler|lar|i|leri|lari)?\b/],
      electric: ["Elektrik və işıqlandırma", /\b(?:akkumulyator|generator|starter|fara|ksenon)\w*\b/],
      oils: ["Yağ və filtrlər", /\b(?:motor yagi|muherrik yagi|yag filtri|hava filtri|yanacaq filtri)\b/],
      body: ["Kuzov", /\b(?:kuzov|kapot|bamper|bufer|yan guzgu)\w*\b/],
      engine: ["Mühərrik detalları", /\b(?:porsen|klapan|qrm|silindr basligi|dirsekli val|motor yastigi)\w*\b/],
      braking: ["Əyləc sistemi", /\b(?:eylec|tormoz|balata)\w*\b/],
      accessory: ["Aksesuarlar", /\b(?:avto aksesuar|avtomobil ortuyu|oturacaq uzluyu|avtomobil ucun tutacaq|ayaqalti)\w*\b/],
    },
  },
  {
    categories: [14, 42, 56], id: "part_source", label: "Hissənin mənşəyi",
    choices: {
      original: ["Orijinal", /\b(?<!qeyri[- ])(?:orijinal|original|oem|zavod istehsali)\b(?! (?:deyil|yox))/],
      replacement: ["Analoq", /\b(?:analoq|alternativ istehsal|aftermarket|qeyri[- ]orijinal)\b/],
    },
  },
  {
    categories: [58, 62], id: "machine_drive", label: "Hərəkət sistemi",
    choices: {
      tracks: ["Tırtıllı", /\b(?:tirtilli|zencirli texnika|guseni[c]+ali)\b/],
      wheels: ["Təkərli", /\b(?:tekerli|teker ustunde)\b/],
    },
  },
  { categories: [62], id: "tractor_hours", label: "İşləmə saatı", unit: "saat", integer: true,
    measure: /\b(?<!\d[.,])(\d{1,3}[ .]\d{3}|\d{1,6})\s*(?:moto[- ]?saat|saat isleyib)\b/ },
  { categories: [61], id: "truck_payload", label: "Yükgötürmə qabiliyyəti", unit: "t",
    measure: /\b(?:yukgoturme(?: qabiliyyeti)?|dasima gucu)\s*[:–-]?\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:ton|t)\b/ },
  { categories: [84], id: "foreign_country", label: "Ölkə", choices: {
    tr: ["Türkiyə", /\b(?:turkiye|istanbul|antalya|izmir|ankara)(?:da|de|nin)?\b/],
    ge: ["Gürcüstan", /\b(?:gurcustan|tbilisi|batumi)(?:da|de|in)?\b/],
    ae: ["BƏƏ", /\b(?:bee|dubay|dubai|ebu dabi)(?:da|de)?\b/],
    ru: ["Rusiya", /\b(?:rusiya|moskva|sankt[- ]peterburq)(?:da|de)?\b/],
  } },
];
