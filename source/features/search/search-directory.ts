import type { SearchDirectory } from "@/components/search-directory";
import { getOwnerships } from "@/features/ownerships/api";
import { searchWords } from "./search-relevance";
import { publicInventory } from "./public-search";
import { getLocalSamples } from "./local-samples";

function keywords(description?: string, business?: string | null) {
  return [...new Set(searchWords([business, description].join(" ")))].slice(0, 64).join(" ");
}

export async function searchDirectory(): Promise<SearchDirectory> {
  const [rows, businesses] = await Promise.all([publicInventory(), getOwnerships().catch(() => [])]);
  const listings: SearchDirectory["listings"] = (rows ?? []).map(item => [
    String(item.id), item.title, item.id_slug, Number(item.category_id ?? item.category?.id), String(item.price ?? ""),
    keywords(item.description, item.ownership?.title), item.image || "",
  ]);
  for (const item of getLocalSamples()) {
    listings.push([item.id, item.title, item.slug, Number(item.categoryId), String(item.priceAmount ?? ""), keywords(item.description), ""]);
  }
  return { complete: rows !== null, listings, businesses: businesses.map(item => [item.id, item.title]) };
}
