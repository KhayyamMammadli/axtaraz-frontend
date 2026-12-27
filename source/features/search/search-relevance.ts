import { productConcept } from "./product-concepts";
import { relatedToProduct } from "./product-intent";
import { nearWord } from "./search-spelling";
import type { AdType } from "@/features/listings/ad-types";
import { normalizeCatalogText } from "./catalog-option-matching";
import { numberMatch, queryIntent, type NumberListing } from "./category-intent";
import { nearTitleWord, relatedTitleQueries, searchWords } from "./search-vocabulary";
export { searchWords } from "./search-vocabulary";

type Searchable = NumberListing & { adType?: AdType; description?: string; category?: string; business?: { name: string } };

/** Every token must match. A current title outranks a description or category match. */
export function searchScore(item: Searchable, term: string) {
  return compileQuery(term).score(item);
}

// Keep complete title matches above incidental mentions. Within an ad type,
// a product outranks its parts even if only the part title is an exact phrase.
const exactTitleScore = 100;
const titleTokenScore = 12;
const productBonus = exactTitleScore + 1;
const typeStride = 2 * productBonus;
const serviceTrades = new Set(["87", "88", "98"]);
const modelSuffixes = new Set(["pro", "max", "plus", "mini", "ultra", "lite"]);

// Within a numbered model family prefer the requested edition. Keep variants
// available when they are the only stock, behind an equally relevant exact edition.
function extraEdition(title: string[], query: string[]) {
  return title.some((word, index) => {
    if (!modelSuffixes.has(word) || query.includes(word)) return false;
    const previous = title[index - 1];
    if (word === "max" && previous === "pro") return query.includes("pro");
    return /^\d+$/.test(previous) && query.includes(previous);
  });
}

// These prefixes start unrelated words, even after diacritics are folded.
// Keep ordinary plurals searchable without treating "su keçirməyən" as "keçi".
function unrelatedPrefix(token: string, word: string) {
  return (token === "keci" && /^keci(?:r|d(?!e|ir)|b|lm)/.test(word))
    || (token === "hazir" && /^(?:hazirli|hazirla|hazirda)/.test(word));
}

// A quantity describes a feature, not necessarily the model following a brand.
// Require its unit alongside the number to avoid mixing unrelated measurements.
const units = new Set(["ton", "kq", "kvadrat", "sot", "hz", "gb", "tb", "olcu", "yerlik", "at", "proqram"]);

function hasPair(words: string[], number: string, unit: string) {
  return words.some((word, index) => word === number && words[index + 1] === unit);
}

function scoreWords(item: Searchable, title: string[], query: string[], related: ReturnType<typeof relatedToProduct>) {
  if (!query.length) return 0;
  const phrase = query.join(" ");
  const heading = title.join(" ");
  const titleScore = (base: number) => {
    const subject = heading.includes(" ") && item.title.includes(" + ")
      ? searchWords(item.title.split(" + ", 1)[0]).join(" ") : heading;
    const score = related(subject, normalizeCatalogText(item.category ?? "")) ? base : productBonus + base;
    return extraEdition(title, query) ? score * 0.9 : score;
  };
  if (heading === phrase) return titleScore(exactTitleScore);
  if (query.length > 1 && (` ${heading} `).includes(` ${phrase} `)) return titleScore(20);
  const model = query.findIndex((word, index) => index > 0 && /^\d+$/.test(word) && /^\p{L}+$/u.test(query[index - 1]));
  // A different model in the title must not match a battery life or warranty in the description.
  const measured = model > 0 && units.has(query[model + 1]);
  const sized = model > 0 && hasPair(title, query[model], "olcu");
  const engine = String(item.categoryId) === "57" && model > 0 && /^\d$/.test(query[model]) && /^\d$/.test(query[model + 1]);
  if (model > 0 && !measured && !sized && !engine && title.some((word, i) => (word === query[model - 1] || nearWord(word, query[model - 1])) && /^\d+$/.test(title[i + 1])
    && title[i + 1] !== query[model]
    && !(word === "ryzen" && /^[3579]$/.test(title[i + 1]) && title[i + 2] === query[model]))) return 0;
  let content: string[] | undefined;
  if ((measured || engine) && !hasPair(title, query[model], query[model + 1])) {
    content = searchWords([item.category, item.description, item.business?.name].join(" "));
    if (!hasPair(content, query[model], query[model + 1])) return 0;
  }
  let score = 0;
  // Require an exact anchor for a second correction and never fuzz digits.
  const correctionLimit = query.length >= 3 && query.some(token => title.includes(token)) ? 2 : 1;
  let corrections = 0;
  let titleOnly = true;
  for (const token of query) {
    const prefix = (word: string) => token.length >= 2 && !/\d/.test(token) && word.startsWith(token) && !unrelatedPrefix(token, word);
    if (title.includes(token)) score += titleTokenScore;
    else if (title.some(prefix)) score += 9;
    else if (corrections < correctionLimit && title.some(word => !unrelatedPrefix(token, word) && nearTitleWord(token, word))) {
      corrections++;
      score += 7;
    } else {
      titleOnly = false;
      content ??= searchWords([item.category, item.description, item.business?.name].join(" "));
      if (token === "usta" && title.some(word => word === "temir" || word === "qurasdirma")
        && serviceTrades.has(String(item.categoryId))) score += 5;
      else if (content.includes(token)) score += 5;
      else if (content.some(prefix)) score += 3;
      else return 0;
    }
  }
  const average = score / query.length;
  return titleOnly ? titleScore(average) : average;
}

// Interpret standalone marketplace labels only at the edges of a search.
// Keep the original spelling of the product for the remote index.
const intentLabels = new Map<string, AdType>([
  ["axtarilir", "wanted"], ["aliram", "wanted"],
  ["itkin", "lost"], ["itib", "lost"], ["itirilmis", "lost"],
  ["satilir", "offer"], ["teklif edilir", "offer"],
]);

export function listingQuery(term: string) {
  const text = term.trim();
  const words = text.split(/\s+/);
  for (const length of [1, 2]) {
    if (words.length < length) break;
    const first = intentLabels.get(normalizeCatalogText(words.slice(0, length).join(" ")));
    if (first) return { text: words.slice(length).join(" "), type: first };
    const last = intentLabels.get(normalizeCatalogText(words.slice(-length).join(" ")));
    if (last) return { text: words.slice(0, -length).join(" "), type: last };
  }
  return { text, type: undefined };
}

// Prefer offers for a neutral product lookup, but never lift description-only
// matches above a matching title. Explicit sorting is handled by the caller.
const typePriority = { offer: 2, wanted: 1, lost: 0 };
const requestLabel = /\b(?:axtariram|axtarilir|aliram|teleb olunur)\b/;
const jobIntent = /\b(?:is|isi|isci|vakansiya|teleb|maas)\b/;

function compileQuery(term: string) {
  const words = searchWords(term);
  const query = words.join(" ");
  const related = relatedToProduct(query);
  const concept = productConcept(query);
  const alternatives = relatedTitleQueries(query).map(phrase => ({
    tokens: phrase.split(" "), isAccessory: relatedToProduct(phrase),
  }));
  const intent = queryIntent(term, words);
  function score(item: Searchable) {
    if (intent?.number) return numberMatch(item, intent.number) ? productBonus + exactTitleScore : 0;
    // A number mentioned only for contacting the seller does not make a
    // phone or a car a sale of a SIM card or a registration plate.
    if (intent?.numberCategory && item.categoryId != null && String(item.categoryId) !== intent.id) return 0;
    // Model names rarely contain the generic word "car". Keep toys,
    // rentals and spare parts behind cars for a bare category query.
    if (query === "avtomobil" && String(item.categoryId) === "57") return productBonus + exactTitleScore;
    const title = searchWords(item.title);
    const direct = scoreWords(item, title, words, related);
    // Preserve every qualifier next to a known category or product number.
    if (intent && String(item.categoryId) === intent.id) {
      const scoped = intent.remaining.length ? scoreWords(item, title, intent.remaining, related) : titleTokenScore;
      if (scoped) return Math.max(direct, scoped);
    }
    if (direct) return direct;
    if (concept?.(Number(item.categoryId), title)) return titleTokenScore - 1;
    if (!alternatives.length) return 0;
    // A related phrase needs all its tokens in the title, without typo
    // correction. Incidental mentions and accessories do not qualify.
    const heading = title.join(" ");
    return alternatives.some(({ tokens, isAccessory }) =>
      tokens.every(token => title.includes(token)) && !isAccessory(heading, "")
    ) ? titleTokenScore - 1 : 0;
  }
  return { query, score };
}

export function listingScorer(term: string) {
  if (!term.trim()) return () => 1;
  const { query, score: relevance } = compileQuery(term);
  const preferSupply = !requestLabel.test(query) && !jobIntent.test(query);
  return (item: Searchable) => {
    const score = relevance(item);
    if (!score) return 0;
    const priority = typePriority[item.adType ?? "offer"];
    const rank = score >= titleTokenScore ? score + typeStride * priority : score + priority / exactTitleScore;
    // Some requests are posted as offers. Keep them visible, but favour the
    // service or item itself for neutral searches with comparable matches.
    if (preferSupply && score !== exactTitleScore && score !== productBonus + exactTitleScore &&
      (item.adType === "wanted" || requestLabel.test(normalizeCatalogText(item.title)))) {
      return Math.max(0.1, rank - 2);
    }
    return rank;
  };
}

function scoredListings<T extends Searchable>(items: T[], term: string) {
  const score = listingScorer(term);
  return items.map(item => ({ item, score: score(item) }));
}

/** Reorder matches already validated by a search provider without losing any rows. */
export function orderListingMatches<T extends Searchable>(items: T[], term: string) {
  return scoredListings(items, term).sort((a, b) => b.score - a.score).map(match => match.item);
}

export function rankListings<T extends Searchable>(items: T[], term: string, keepOrder = false) {
  const matches = scoredListings(items, term).filter(match => match.score > 0);
  if (!keepOrder) matches.sort((a, b) => b.score - a.score);
  return matches.map(match => match.item);
}


/** One card per actual listing. A local hit and its remote copy may arrive together. */
export function topSuggestions<T extends { id: string | number; rank: number; sample: boolean }>(items: T[]) {
  const seen = new Set<string>();
  return [...items].sort((a, b) => b.rank - a.rank || Number(a.sample) - Number(b.sample))
    .filter(item => {
      const id = String(item.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }).slice(0, 4);
}

/** Return plain text, never HTML supplied by the seller. */
export function descriptionHit(item: Searchable, term: string) {
  if (!item.description || !term || searchScore({ title: item.title }, term)) return;
  const text = item.description.replace(/<[^>]*>|&nbsp;|&#160;/gi, " ").replace(/\s+/g, " ").trim();
  const title = searchWords(item.title);
  const missing = searchWords(term).filter(token => !title.includes(token));
  if (!missing.length) return;
  for (const match of text.matchAll(/\p{L}+|\p{N}+/gu)) {
    const [normalized] = searchWords(match[0]);
    if (!normalized || !missing.some(token => normalized === token || (token.length > 1 && !/\d/.test(token) && normalized.startsWith(token)))) continue;
    const start = match.index;
    const end = start + match[0].length;
    return {
      before: (start > 12 ? "…" : "") + text.slice(Math.max(0, start - 12), start),
      match: match[0], after: text.slice(end, end + 48) + (text.length > end + 48 ? "…" : ""),
    };
  }
}
