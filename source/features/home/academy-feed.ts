import type { Listing } from "@/features/listings/data";
import type { FeedTab } from "./feed-api";

// The development catalogue has no server publication dates or paid placements.
// Keep the order of server results and spread priced courses across the first page.
export function withAcademyCourses(items: Listing[], courses: Listing[], tab: FeedTab) {
  if (!courses.length || (tab !== "latest" && tab !== "sale")) return items;
  const seen = new Set(items.map(item => item.id));
  const eligible = courses.filter(course => {
    if (!course.priceAmount || (tab === "sale" && !course.oldPrice) || seen.has(course.id)) return false;
    seen.add(course.id);
    return true;
  });
  if (!eligible.length) return items;
  const result = [...items];
  eligible.forEach((course, i) => result.splice(1 + i * 4, 0, course));
  return result;
}
