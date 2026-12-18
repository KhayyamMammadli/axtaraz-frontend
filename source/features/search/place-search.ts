import { normalizeCatalogText } from "./catalog-option-matching";

const lines = [
  ["Qırmızı xətt", "İçərişəhər", "Sahil", "Gənclik", "Nərimanov", "Nəriman Nərimanov", "Bakmil", "Ulduz", "Koroğlu", "Qara Qarayev", "Neftçilər", "Xalqlar dostluğu", "Əhmədli", "Həzi Aslanov"],
  ["Yaşıl xətt", "Dərnəgül", "Azadlıq prospekti", "Nəsimi", "20 Yanvar", "İnşaatçılar", "Elmlər Akademiyası", "Nizami", "Cəfər Cabbarlı", "Xətai", "Şah İsmayıl Xətai"],
  ["Bənövşəyi xətt", "Xocəsən", "Avtovağzal", "8 Noyabr"],
  ["Qırmızı və yaşıl xətlər", "28 May"],
  ["Yaşıl və bənövşəyi xətlər", "Memar Əcəmi"],
];
const lineByStation = new Map(lines.flatMap(([line, ...stations]) =>
  stations.map(station => [normalizeCatalogText(station), line] as const)));

export function metroLine(name: string) {
  return lineByStation.get(normalizeCatalogText(name).replace(/ (?:m[.]?|metrosu)$/, "")) ?? "Digər stansiyalar";
}

export function placeMatch(title: string, query: string) {
  const text = title.trim().replace(/\s+/g, " ");
  const term = normalizeCatalogText(query);
  const index = normalizeCatalogText(text).indexOf(term);
  return index < 0 ? null : { before: text.slice(0, index), match: text.slice(index, index + term.length), after: text.slice(index + term.length) };
}
