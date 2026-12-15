import { normalizeCatalogText } from "./catalog-option-matching";

const equivalents: Record<string, string> = {
  "трактор": "traktor", tractor: "traktor", traxtor: "traktor", traktorlar: "traktor",
  "аифон": "iphone", ayfon: "iphone", "самсунг": "samsung",
  "телефон": "telefon", smartfon: "telefon", "смартфон": "telefon",
  notbuk: "noutbuk", laptop: "noutbuk", "ноутбук": "noutbuk",
  masin: "avtomobil", "машина": "avtomobil", "автомобиль": "avtomobil",
  "квартира": "menzil", "аренда": "kiraye", "холодильник": "soyuducu",
  "диван": "divan", "велосипед": "velosiped", "телевизор": "televizor",
  "шины": "sin", "наушники": "qulaqciq", kabro: "qab",
};

export function searchWords(value: string) {
  const words = normalizeCatalogText(value).match(/\p{L}+|\p{N}+/gu) ?? [];
  return words.map(word => Object.hasOwn(equivalents, word) ? equivalents[word] : word);
}

function transposed(a: string, b: string) {
  if (a.length < 5 || a.length !== b.length || /\d/.test(a + b)) return false;
  const i = [...a].findIndex((letter, n) => b[n] !== letter);
  return i >= 0 && i < a.length - 1 && b === a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2);
}

type Searchable = { title: string; description?: string; category?: string; business?: { name: string } };

/** Every token must match. A current title outranks a description or category match. */
export function searchScore(item: Searchable, term: string) {
  const query = searchWords(term);
  if (!query.length) return 0;
  const title = searchWords(item.title);
  if (title.join(" ") === query.join(" ")) return 100;
  const content = searchWords([item.category, item.description, item.business?.name].join(" "));
  let score = 0;
  for (const token of query) {
    const prefix = (word: string) => token.length >= 2 && !/\d/.test(token) && word.startsWith(token);
    if (title.includes(token)) score += 12;
    else if (title.some(prefix)) score += 9;
    else if (content.includes(token)) score += 5;
    else if (content.some(prefix)) score += 3;
    else if (title.some(word => transposed(token, word))) score += 2;
    else return 0;
  }
  return score / query.length;
}
