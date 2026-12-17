import { normalizeCatalogText } from "./catalog-option-matching";
import { nearWord, normalizeCyrillic } from "./search-spelling";

// Only known equivalents are folded. Stemming every word breaks short brands,
// and expanding a whole category into each of its products invents matches.
const equivalents: Record<string, string> = {
  tractor: "traktor", traxtor: "traktor", traktorlar: "traktor", ayfon: "iphone", smartfon: "telefon",
  notbuk: "noutbuk", laptop: "noutbuk", masin: "avtomobil", kolonka: "dinamik", dinamikler: "dinamik",
  noutbook: "noutbuk", notebook: "noutbuk", makbuk: "macbook", black: "qara", white: "ag", blue: "goy", kabro: "qab",
  nomer: "nomre", nomresi: "nomre", nomreler: "nomre", nomreleri: "nomre", avto: "avtomobil",
  tormoz: "eylec",
  catering: "keyterinq", montaj: "qurasdirma", montaji: "qurasdirma", qurasdirilmasi: "qurasdirma",
  yuvasi: "yuva", dayesi: "daye", kirayesi: "kiraye", kirayeye: "kiraye",
  icare: "kiraye", icareye: "kiraye", icaresi: "kiraye", vakansiyalar: "vakansiya",
  dersliyi: "derslik", masasi: "masa", qapisi: "qapi", cantasi: "canta", oturacagi: "oturacaq",
  tekerler: "teker", tekerleri: "teker", sinler: "sin", sinleri: "sin", lastik: "sin",
  komputerler: "komputer", telefonlar: "telefon", avtomobiller: "avtomobil", menziller: "menzil",
};

export function searchWords(value: string) {
  const text = normalizeCatalogText(normalizeCyrillic(value))
    .replace(/\b(yay|qis|dord fesil) teker/g, "$1 sin")
    .replace(/\bpaltar\s+yuyan/g, "paltaryuyan")
    .replace(/\bqab\s+yuyan/g, "qabyuyan")
    .replace(/\byuk\s+dasima/g, "yukdasima")
    .replace(/\btoz\s+soran/g, "tozsoran")
    .replace(/\bkolyaska\b/g, "usaq arabasi")
    .replace(/\bsim[- ]?karti?\b/g, "sim kart");
  const words = text.match(/\p{L}+|\p{N}+/gu) ?? [];
  return words.map(word => Object.hasOwn(equivalents, word) ? equivalents[word] : word);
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
