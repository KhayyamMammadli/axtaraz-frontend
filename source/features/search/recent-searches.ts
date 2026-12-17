import { parsePastedPlate } from "@/features/listings/registration-plates";

export function recentTerms(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const terms = new Map<string, string>();
  for (const value of values) {
    if (typeof value !== "string") continue;
    const term = value.trim().replace(/\s+/g, " ");
    // Keep potentially identifying phone numbers, plates and addresses out of the dropdown.
    if (term.length < 2 || term.length > 100 || /@|:\/\/|(?:\d[\s()+.-]*){7}/.test(term) ||
      parsePastedPlate(term) || /\b\d{2,3}[ -]?[a-z]{2}[ -]?\d{3}\b/i.test(term)) continue;
    const key = term.toLocaleLowerCase("az-AZ");
    if (!terms.has(key)) terms.set(key, term);
    if (terms.size >= 5) break;
  }
  return [...terms.values()];
}

export function readRecent(key?: string) {
  try {
    return key ? recentTerms(JSON.parse(sessionStorage.getItem(key) ?? "[]")) : [];
  } catch {
    return [];
  }
}

export function writeRecent(key: string | undefined, values: string[]) {
  if (!key) return;
  const terms = recentTerms(values);
  try {
    if (terms.length) sessionStorage.setItem(key, JSON.stringify(terms));
    else sessionStorage.removeItem(key);
  } catch {
    // Search must still work with storage disabled.
  }
}

export function rememberSearch(key: string | undefined, term: string) {
  if (key && term.trim()) writeRecent(key, [term, ...readRecent(key)]);
}
