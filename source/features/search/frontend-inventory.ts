import type { Listing } from "@/features/listings/data";
import { trainingListings } from "@/features/ownerships/training-inventory";
import { getLocalSamples } from "./local-samples";
import { rankListings } from "./search-relevance";

export type FrontendListing = Listing & {
  categoryId: string;
  parentId: string;
  categoryName: string;
  href: string;
};

// Official catalog entries and generated test examples have independent lifecycles.
export function frontendInventory(categoryId?: string, term = "") {
  const examples = getLocalSamples(categoryId, term);
  if (categoryId && categoryId !== "4" && categoryId !== "94") return examples;
  const courses = trainingListings().filter(course => course.priceAmount);
  if (!courses.length) return examples;
  return term.trim() ? rankListings([...courses, ...examples], term) : [...examples, ...courses];
}
