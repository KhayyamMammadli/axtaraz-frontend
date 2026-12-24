import { MOBILE_NUMBERS_CATEGORY, mobileNumberFromListing, parseMobileNumber, type MobileNumber } from "@/features/listings/mobile-numbers";
import { REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { nearWord } from "./search-spelling";
import { searchWords } from "./search-vocabulary";

// The category itself proves these phrases. Product names such as "iPhone"
// are useful posting hints but they do not describe every ad in a category.
export const categoryPhrases: Record<string, string[]> = {
  [MOBILE_NUMBERS_CATEGORY]: ["mobil nömrə", "telefon nömrəsi", "nömrə telefon", "sim kart", "simkart", "nömrə mobil"],
  [REGISTRATION_PLATES_CATEGORY]: ["dövlət qeydiyyat nişanı", "dövlət nömrə nişanı", "avtomobil nömrəsi", "maşın nömrəsi",
    "avto nömrə", "qeydiyyat nişanı", "nömrə avtomobil", "dövlət nömrəsi"],
  65: ["mobil telefon", "cib telefonu"],
  69: ["dizüstü kompüter", "noutbuk"],
  75: ["fotoaparat"],
  77: ["masaüstü kompüter"],
  79: ["mənzil"],
  94: ["təlim kursu", "kurs"],
  104: ["dayə", "uşaq baxıcısı"],
  165: ["vakansiya", "iş elanı", "işi", "iş"],
};

const phrases = Object.entries(categoryPhrases).flatMap(([id, labels]) =>
  labels.map(label => ({ id, words: searchWords(label) }))).sort((a, b) => b.words.length - a.words.length);

function categoryIntent(words: string[]) {
  for (const phrase of phrases) {
    if (phrase.words.length > words.length) continue;
    for (let start = 0; start <= words.length - phrase.words.length; start++) {
      if (phrase.id === "165" && words.length === 1 && words[0] !== "vakansiya") continue;
      let edits = 0;
      if (phrase.words.every((part, i) => {
        const token = words[start + i];
        return token === part || (phrase.words.length > 1 && nearWord(part, token) && ++edits === 1);
      })) return { id: phrase.id, remaining: [...words.slice(0, start), ...words.slice(start + phrase.words.length)] };
    }
  }
}

export type NumberListing = { title: string; categoryId?: number | string | null; mobileNumber?: MobileNumber };

export function numberMatch(item: NumberListing, expected: MobileNumber) {
  if (!item.mobileNumber && String(item.categoryId) !== MOBILE_NUMBERS_CATEGORY) return false;
  const number = item.mobileNumber ?? mobileNumberFromListing(item.title);
  return number?.prefix === expected.prefix && number.digits === expected.digits;
}

export function queryIntent(term: string, words: string[]) {
  const number = parseMobileNumber(term);
  if (number) return { id: MOBILE_NUMBERS_CATEGORY, numberCategory: true, number, remaining: [] };
  const category = categoryIntent(words);
  if (!category) return;
  return {
    ...category,
    numberCategory: category.id === MOBILE_NUMBERS_CATEGORY || category.id === REGISTRATION_PLATES_CATEGORY,
    number: category.id === MOBILE_NUMBERS_CATEGORY ? parseMobileNumber(category.remaining.join(" ")) : undefined,
  };
}
