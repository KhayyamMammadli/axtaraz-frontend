import { publicBusinesses, publicPosts } from "./public-entries";
import type { ListingDirectory } from "@/components/search-directory";
import { businessEntry, postEntry, previewEntry } from "./universal-search";

// Ads are NOT sent to the browser any more (the whole feed went into every page): while the visitor types, the browser
// asks search.axtar.az /search/suggestions itself (components/search-suggestions.tsx). Businesses and posts stay.
const noListings: ListingDirectory = { complete: false, categoryTitles: {}, listings: [] };

export function searchDirectory() {
  return {
    products: Promise.resolve(noListings),
    businesses: publicBusinesses().then(rows => rows.map(row => previewEntry(businessEntry(row)))).catch(() => []),
    posts: publicPosts().then(rows => rows.map(row => previewEntry(postEntry(row)))).catch(() => []),
  };
}
