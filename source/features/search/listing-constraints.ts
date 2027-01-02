import { normalizeCatalogText } from "./catalog-option-matching";
import { propertyRegions } from "./property-geography";
import { listingQuery } from "./search-relevance";

// A model number, room count or year alone is never a price.
const number = String.raw`(\d{1,3}(?:[.,]\d{3})+|\d{1,10})(?:\s*(min|тыс))?`;
const currency = String.raw`(?:azn|manat|₼|манат(?:ов)?)`;
const end = String.raw`(?=$|[\s,;.!?])`;
const range = new RegExp(String.raw`(?:^|\s)(?:от\s+)?${number}\s*(?:[-–—]|-?dan\s+|-?dən\s+|до\s+)${number}\s*${currency}(?:adək|a\s+qədər|adek|a\s+qeder)?${end}`, "iu");
// Join grouped thousands only within a currency expression. "Flip 6 150–180 AZN"
// must retain the 6 as part of the product name.
const groupedRange = new RegExp(String.raw`\b(\d{1,3}) (\d{3})\s*[-–—]\s*(\d{1,3}) (\d{3})\s*(?=${currency})`, "iu");
const ceiling = new RegExp(String.raw`(?:^|\s)${number}\s*${currency}\s*-?(?:adək|adek|dək|dek|a?\s*qədər|a?\s*qeder|a\s+kimi)${end}`, "iu");
const bound = new RegExp(String.raw`(?:^|\s)(maksimum|max|ən çox|en cox|minimum|ən az|en az|до|от)\s+${number}\s*${currency}${end}`, "iu");
const amount = (digits: string, unit?: string) => Number(digits.replace(/[.,]/g, "")) * (unit ? 1000 : 1);

// For ranking only. The API and listingConstraints apply the price to the actual search.
// Same rules as api.axtar.az / search.axtar.az QueryWords::withoutPrice: change all of them together.
const plainNumber = String.raw`(?:\d{1,3}(?:[.,]\d{3})+|\d{1,9})(?:\s*(?:min|k|тыс\.?)(?!\p{L}))?`;
const groupedNumber = String.raw`(?:\d{1,3}(?:[ .,]\d{3})+|\d{1,9})(?:\s*(?:min|k|тыс\.?)(?!\p{L}))?`;
const money = "(?:azn|manat|₼|манат(?:а|ов)?)";
const limitWord = String.raw`(?:(?:maksimum|max|ən çox|en cox|minimum|ən az|en az|до|от)\s+)?`;
const before = String.raw`(?<![\p{L}\p{N}])`, after = String.raw`(?![\p{L}\p{N}])`;
const priceEnding = String.raw`(?:\s*-?\s*(?:a?d[əe]k|[aə]?\s*q[əe]d[əe]r|a\s+kimi|aras[ıi](?:nda)?|l[ıiuü][qkğ]|лык|[aəe]|d[aəe]n(?:\s+(?:aşağı|asagi|ucuz|yuxarı|yuxari|baha|çox|cox|az))?))?`;
const price = money + priceEnding + after;
const year = String.raw`(?:19|20)\d{2}`;
const pricePhrases: [RegExp, string][] = [
  [String.raw`${before}(\d{1,3}) (\d{3}\s*[-–—~]\s*\d{1,3} \d{3}\s*${money})`, "$1$2"],
  [String.raw`${before}${limitWord}${plainNumber}\s*${money}?\s*(?:[-–—~]|-?d[aəe]n(?!\p{L})|ilə|ile|до)\s*${groupedNumber}\s*${price}`, " "],
  [String.raw`${before}(?!${year}\s*-?d[aəe]n\s+${year}(?!\d))${plainNumber}\s*-?d[aəe]n\s+${groupedNumber}\s*-?(?:a?d[əe]k|y?[aəe](?:\s*(?:q[əe]d[əe]r|kimi))?)${after}`, " "],
  [String.raw`^\s*${plainNumber}\s+${plainNumber}\s*${price}`, " "],
  [String.raw`${before}${limitWord}${plainNumber}\s*${price}`, " "],
].map(([pattern, replacement]) => [new RegExp(pattern, "giu"), replacement]);

export function withoutPrice(words: string) {
  const text = pricePhrases.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), words)
    .replace(/\s+/g, " ").trim();
  return /[\p{L}\p{N}]/u.test(text) ? text : words;
}

// These districts have no independent city ID in the listing form.
// Keep their names searchable in addresses and titles, including locative forms.
const textRegions = new Set(["Abşeron", "Babək", "Kəngərli", "Sədərək"]);
const cities = new Map<string, string>();
for (const name of [...propertyRegions, "Xırdalan"]) {
  const key = normalizeCatalogText(name);
  for (const suffix of ["", "da", "de", "daki", "deki"]) cities.set(key + suffix, name);
}
cities.set("баку", "Bakı");
cities.set("baku", "Bakı");
cities.set("гянджа", "Gəncə");
cities.set("сумгаит", "Sumqayıt");

export function listingConstraints(term: string) {
  let text = term.trim().replace(/\s+/g, " ");
  let from: number | undefined, to: number | undefined;
  text = text.replace(groupedRange, "$1$2–$3$4 ");
  const pair = text.match(range);
  const cap = text.match(ceiling);
  const limit = text.match(bound);
  if (pair) {
    from = amount(pair[1], pair[2] || (pair[1].length <= 3 ? pair[4] : undefined));
    to = amount(pair[3], pair[4]);
    if (from > to) [from, to] = [to, from];
    text = text.replace(pair[0], " ");
  } else if (cap) {
    to = amount(cap[1], cap[2]);
    text = text.replace(cap[0], " ");
  } else if (limit) {
    const value = amount(limit[2], limit[3]);
    if (/^(minimum|ən az|en az|от)$/iu.test(limit[1])) from = value;
    else to = value;
    text = text.replace(limit[0], " ");
  }
  const words = text.trim().split(/\s+/);
  const locations: string[] = [];
  const remaining = words.flatMap((word, index) => {
    const place = cities.get(normalizeCatalogText(word.replace(/[,;]$/, "")));
    // "Bakı prospekti" is a street name. Do not turn it into a region filter.
    if (!place || /^(prospekt|kuce|park|metro|universitet)/.test(normalizeCatalogText(words[index + 1] ?? ""))) return [word];
    if (textRegions.has(place)) return [place];
    if (!locations.includes(place)) locations.push(place);
    return [];
  });
  const query = listingQuery(remaining.join(" ").replace(/^[,; ]+|[,; ]+$/g, ""));
  return { ...query, locations, from, to };
}

export function combinedPrices(selection: { priceFrom?: string; priceTo?: string }, query: ReturnType<typeof listingConstraints>) {
  const priceFrom = query.from === undefined ? selection.priceFrom : String(Math.max(Number(selection.priceFrom || 0), query.from));
  const priceTo = query.to === undefined ? selection.priceTo : String(Math.min(Number(selection.priceTo || Infinity), query.to));
  return { priceFrom, priceTo };
}
