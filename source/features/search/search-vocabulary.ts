import { transportSearchTerms } from "./transport-search-terms";
import { serviceSearchTerms } from "./service-search-terms";
import { homeSearchTerms } from "./home-search-terms";
import { normalizeCatalogText } from "./catalog-option-matching";
import { propertyNeighborhoods, propertyTerritories } from "./property-geography-data";
import { nearWord, normalizeCyrillic } from "./search-spelling";

// Only known equivalents are folded. Stemming every word breaks short brands,
// and expanding a whole category into each of its products invents matches.
const equivalents: Record<string, string> = {
  ...transportSearchTerms, ...serviceSearchTerms, ...homeSearchTerms,
  tractor: "traktor", traxtor: "traktor", traktorlar: "traktor", ayfon: "iphone", smartfon: "telefon",
  notbuk: "noutbuk", laptop: "noutbuk", masin: "avtomobil", kolonka: "dinamik", dinamikler: "dinamik",
  noutbook: "noutbuk", notebook: "noutbuk", makbuk: "macbook", black: "qara", white: "ag", blue: "goy", kabro: "qab",
  kg: "kq", kamri: "camry",
  nomer: "nomre", nomresi: "nomre", nomreler: "nomre", nomreleri: "nomre", avto: "avtomobil",
  tormoz: "eylec", elektrikli: "elektrik", baqaji: "baqaj", cetiri: "cetir",
  filtri: "filtr", filtrler: "filtr", filtrleri: "filtr",
  sobasi: "soba", krossovkalar: "krossovka", krosovka: "krossovka",
  catering: "keyterinq", montaj: "qurasdirma", montaji: "qurasdirma", qurasdirilmasi: "qurasdirma",
  yuvasi: "yuva", dayesi: "daye", kirayesi: "kiraye", kirayeye: "kiraye",
  icare: "kiraye", icareye: "kiraye", icaresi: "kiraye", vakansiyalar: "vakansiya",
  dersliyi: "derslik", masasi: "masa", qapisi: "qapi", cantasi: "canta", oturacagi: "oturacaq",
  tekerler: "teker", tekerleri: "teker", sinler: "sin", sinleri: "sin", lastik: "sin",
  komputerler: "komputer", telefonlar: "telefon", avtomobiller: "avtomobil", menziller: "menzil",
};

// Only remove location endings from known place names, never from brands.
const places = new Set([
  ...propertyTerritories.flatMap(([, district, , settlements]) => [
    district.replace(/ (rayonu|şəhəri)$/, ""), ...settlements,
  ]),
  ...Object.values(propertyNeighborhoods).flat(),
].map(normalizeCatalogText));

function normalizeToken(word: string) {
  if (Object.hasOwn(equivalents, word)) return equivalents[word];
  const base = word.replace(/d[ae](?:ki)?$/, "");
  return base !== word && places.has(base) && !places.has(word) ? base : word;
}

export function searchWords(value: string) {
  const text = normalizeCatalogText(normalizeCyrillic(value))
    .replace(/\bwi[\s-]+fi\b/g, "wifi")
    .replace(/(\d)\s*(?:kv\.?\s*m|kvadrat(?:\s+metr)?|m\s*2)(?![a-z0-9])/g, "$1 kvadrat")
    .replace(/\belektro\s*velosiped/g, "elektrik velosiped")
    .replace(/\b(biznes|business)[ -](?:lunch|lanc)\b/g, "biznes lanc")
    .replace(/\bboy olcen\b/g, "boyolcen")
    .replace(/\bpin[qg][ -]?pon[qg]\b/g, "stolustu tennis")
    .replace(/\butu stolu?\b/g, "utu masa")
    .replace(/\bgece (?:lampasi|lampalari|isigi)\b/g, "gece isiq")
    .replace(/\b(?:yemek|qidalanma) (?:kreslosu|oturacagi|stulu)\b/g, "yemek stul")
    .replace(/\b(paltar|geyim) tikilisi\b/g, "$1 tikisi")
    .replace(/\botbicen\b/g, "ot bicen")
    .replace(/\b(pisik|it|qus) (?:ucun )?evi\b/g, "$1 yuva")
    .replace(/\b(qadin|kisi) ucun etir\b/g, "$1 etir")
    .replace(/\bveb\s+sayt/g, "vebsayt")
    .replace(/\brent\s+a\s+car\b/g, "avtomobil kiraye")
    .replace(/\bps\s*([1-5])\b/g, "playstation $1")
    .replace(/\bplay\s+station\b/g, "playstation")
    .replace(/\b(yay|qis|dord fesil) teker/g, "$1 sin")
    .replace(/\bpaltar\s+yuyan/g, "paltaryuyan")
    .replace(/\bqab\s+yuyan/g, "qabyuyan")
    .replace(/\b(paltaryuyan|qabyuyan|tikis)\s+masin(?:i|lari)?\b/g, "$1")
    .replace(/\byuk\s+dasima/g, "yukdasima")
    .replace(/\btoz\s+soran/g, "tozsoran")
    .replace(/\bkolyaska\b/g, "usaq arabasi")
    .replace(/\bsim[- ]?karti?\b/g, "sim kart");
  const words = text.match(/\p{L}+|\p{N}+/gu) ?? [];
  return words.map(normalizeToken);
}

// A typo may be one edit from the original spelling but far from a synonym
// (e.g. an inflected word). Keep that spelling available for correction.
const originalForms = new Map<string, string[]>();
for (const [word, root] of Object.entries(equivalents)) {
  if (word.length >= 5) originalForms.set(root, [...(originalForms.get(root) ?? []), word]);
}

export function nearTitleWord(token: string, word: string) {
  if (nearWord(token, word)) return true;
  if (token.length < 4 || /\d/.test(token)) return false;
  return originalForms.get(word)?.some(form => nearWord(token, form)) ?? false;
}

// Broader expressions are query-only. Never erase qualifiers in an indexed
// title or treat every children's item as a baby product, for example.
const relatedPhrases: [RegExp, string[]][] = [
  [/\btamada\b/, ["toy aparici", "meclis aparici", "merasim aparici"]],
  [/\bkorpe (?:ucun )?yataq desti\b/, ["korpe yataq desti", "besik yataq desti", "usaq yataq desti"]],
  [/\bpesekar soba\b/, ["restoran soba", "senaye soba"]],
  [/\bavtomobil (?:ucun )?baqaj\b/, ["avtomobil baqaj", "dam baqaj"]],
  [/\bkrossovka\b/, ["idman ayaqqabisi"]],
  [/\bbiznes lanc\b/, ["nahar menyusu", "gunorta menyusu"]],
  [/ isi$/, [" vakansiya", " teleb olunur"]],
];

export function relatedTitleQueries(query: string) {
  for (const [pattern, replacements] of relatedPhrases) {
    if (pattern.test(query)) {
      return replacements.map(value => query.replace(pattern, value))
        .filter(value => value !== query);
    }
  }
  return [];
}
