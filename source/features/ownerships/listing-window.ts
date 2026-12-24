import type { PackageQuote } from "./package-match";

const duration = 30;

// Day numbers are one-based, relative to activation. Only publication
// must fall inside the term. Expired listings still count towards usage.
export function listingWindow(plan: Pick<PackageQuote, "days" | "ads">, day: number, count: number, used = 0) {
  if (!Number.isInteger(day) || day < 1 || day > plan.days) return;
  if (!Number.isInteger(used) || used < 0 || !Number.isInteger(count) || count < 1 || count > plan.ads - used) return;
  const lastDay = day + duration - 1;
  return { firstDay: day, lastDay, brandedThrough: Math.min(plan.days, lastDay), duration, remaining: plan.ads - used - count };
}
