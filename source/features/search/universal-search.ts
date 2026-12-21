import { plainArticle } from "@/features/posts/article-images";
import { nearWord } from "./search-spelling";
import type { Ownership } from "@/features/ownerships/api";
import { businessPublicHref } from "@/features/ownerships/storefront";
import { getPostAuthor, getPostCategory, postTags, type BlogPost } from "@/features/posts/api";
import { listingQuery, searchWords } from "./search-relevance";

export type SearchEntry = {
  title: string;
  fields: string;
  body: string;
  href: string;
  image: string;
  detail: string;
};
type TextFields = Pick<SearchEntry, "title" | "fields" | "body">;
export type SearchGroup = "businesses" | "posts" | "listings";

export function businessEntry(item: Ownership): SearchEntry {
  const city = item.city;
  const location = city && city.verified !== false && Number.isSafeInteger(city.id) && Number(city.id) > 0
    && typeof city.title === "string" ? city.title.trim() : "";
  return {
    title: item.title,
    fields: [item.slogan, item.category?.title, item.subdomain, location].join(" "),
    body: item.description ?? "",
    href: businessPublicHref(item),
    detail: [item.category?.title, location].filter(Boolean).join(" · "),
    // A list thumbnail: the min/ size of the storage, the full one only when there is no other
    image: item.main_image || item.main_image_full || "",
  };
}

export function postEntry(item: BlogPost): SearchEntry {
  const author = getPostAuthor(item);
  const category = getPostCategory(item);
  return {
    title: item.title,
    fields: [author, category, ...postTags(item), item.short_description].join(" "),
    body: plainArticle(item.description),
    href: "/post/" + encodeURIComponent(item.slug),
    detail: author || category,
    image: item.attachment || item.attachment_full || "",
  };
}

// The header uses only compact public keywords. Submitted searches use the complete public text.
export function previewEntry(entry: SearchEntry): SearchEntry {
  const keywords = (value: string, limit: number) => [...new Set(searchWords(value))].slice(0, limit).join(" ");
  return { ...entry, fields: keywords(entry.fields, 48), body: keywords(entry.body, 160) };
}

export function isGlobalQuery(term: string, params: URLSearchParams) {
  return term.trim().length >= 2 && !listingQuery(term).type &&
    [...params.keys()].every(key => ["title", "section", "original_title"].includes(key));
}

const guideWords = new Set(["nece", "niye", "nedir", "hansi", "beledci", "meslehet", "bloq"]);
const isGuide = (words: string[]) => words.some(word => guideWords.has(word));

export function rankEntries<T>(items: T[], term: string, entry: (item: T) => TextFields, group: Exclude<SearchGroup, "listings">) {
  const query = searchWords(term);
  if (!query.length) return [];
  const phrase = query.join(" ");
  const compact = query.join("");
  const topic = group === "posts" && isGuide(query)
    ? query.filter(word => !guideWords.has(word) && !["elde", "etmek", "olar", "almaq", "ucun"].includes(word))
    : query;
  const tokens = topic.length ? topic : query;
  return items.flatMap(item => {
    const value = entry(item);
    const title = searchWords(value.title);
    const heading = title.join(" ");
    if (heading === phrase || heading.replaceAll(" ", "") === compact) return [{ item, score: 100 }];
    let fields: string[] | undefined;
    let body: string[] | undefined;
    let total = 0;
    let corrected = false;
    for (const token of tokens) {
      const match = (words: string[]) => words.some(word => word === token ||
        (token.length >= 2 && !/\d/.test(token) && word.startsWith(token)));
      if (match(title)) total += 30;
      else if (match(fields ??= searchWords(value.fields))) total += 12;
      else if (match(body ??= searchWords(value.body))) total += 4;
      else if (!corrected && title.some(word => nearWord(token, word))) {
        corrected = true;
        total += 8;
      } else return [];
    }
    return [{ item, score: total / tokens.length }];
  }).sort((a, b) => b.score - a.score);
}

export function firstGroup(term: string, businessScore = 0, postScore = 0, hasListings = true): SearchGroup {
  if (businessScore === 100) return "businesses";
  if (postScore && (isGuide(searchWords(term)) || postScore === 100)) return "posts";
  if (!hasListings && (businessScore || postScore)) return businessScore >= postScore ? "businesses" : "posts";
  return "listings";
}
