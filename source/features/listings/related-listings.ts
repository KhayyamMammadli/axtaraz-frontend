import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import type { Listing } from "./data";

function words(title: string) {
  return normalizeCatalogText(title).match(/[a-z0-9]+/g) ?? [];
}

function audioFamily(text: string) {
  if (/\b(qulaqliq\w*|airpods\w*|earbuds?|headphones?)\b/.test(text)) return "headphones";
  if (/\b(kolonka\w*|dinamik\w*|sesguclendirici\w*|speakers?|jbl flip)\b/.test(text)) return "speakers";
  if (/\b(mikrofon\w*|microphones?)\b/.test(text)) return "microphones";
}

/** Stable on ties. Do not promote unrelated accessories just because a model number matches. */
export function relatedListings(title: string, rows: Listing[], intent?: Listing["adType"]) {
  const source = new Set(words(title));
  const family = audioFamily([...source].join(" "));
  const seen = new Set<string>();
  const slugs = new Set<string>();
  return rows.flatMap(item => {
    if (item.inactive || !item.slug || /[/?#\\\s]/.test(item.slug) || /^\.{1,2}$/.test(item.slug)) return [];
    if (seen.has(item.id) || slugs.has(item.slug)) return [];
    const terms = new Set(words(item.title));
    const kind = audioFamily([...terms].join(" "));
    if (family && kind && family !== kind) return [];
    seen.add(item.id);
    slugs.add(item.slug);
    const common = [...terms].filter(word => source.has(word));
    const names = common.filter(word => /[a-z]/.test(word) && word.length > 1);
    const model = names.length > 0 && common.some(word => /\d/.test(word));
    const score = (intent && item.adType === intent ? 3 : 0) + (model ? 30 : 0) + (family && family === kind ? 10 : 0) + names.length;
    return [{ item, score }];
  }).sort((a,b) => b.score - a.score).map(row => row.item);
}
