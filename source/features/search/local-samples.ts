import type { Listing } from "@/features/listings/data";
import { parseMobileNumber } from "@/features/listings/mobile-numbers";
import { searchScore } from "./search-relevance";
import { sampleGroups } from "./local-sample-data";

export type LocalSample = Listing & {
  categoryId: string;
  parentId: string;
  categoryName: string;
  href: string;
};

function buildSamples(): LocalSample[] {
  return sampleGroups.flatMap(([id, parent, categoryName, rows]) => rows.map<LocalSample>(([title, price, description, fields, city], index) => {
    const slug = `sample-${id}-${index + 1}`;
    const mobileNumber = id === 71 ? parseMobileNumber(String(fields?.[54])) : undefined;
    return {
      id: slug, slug, href: `/sample-ad/${slug}`, title, description,
      categoryId: String(id), parentId: String(parent), categoryName, category: categoryName,
      image: "", age: "Bu gün", price: `${price.toLocaleString("az-AZ")} ₼`, priceAmount: price,
      location: city ?? (index % 2 ? "Gəncə" : "Bakı"), adType: "offer",
      sellerType: index % 2 && id !== 135 ? "business" : "individual",
      formFieldValues: fields, mobileNumber,
    };
  }));
}

// Server-side only. Local listings never pass through the remote search or mutation APIs.
const samples = process.env.NODE_ENV === "development" && process.env.AXTAR_LOCAL_SAMPLES !== "0"
  ? buildSamples() : [];

export function getLocalSamples(categoryId?: string, term = ""): LocalSample[] {
  if (!samples.length) return [];
  const scoped = samples.filter(item => !categoryId || item.categoryId === categoryId || item.parentId === categoryId);
  if (!term.trim()) return scoped;
  return scoped.map(item => ({ item, score: searchScore(item, term) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}
