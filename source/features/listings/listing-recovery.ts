export function listingAccess(status: unknown) {
  if (typeof status !== "string" || !status.trim()) return "public";
  const state = status.trim().toLowerCase();
  if (state === "deleted" || state === "removed") return "removed";
  return state === "active" ? "public" : "owner";
}

// A new tab may have no session history. Only reuse an internal search page.
export function searchReferrer(referrer: string, origin: string) {
  try {
    const url = new URL(referrer);
    if (url.origin === origin && (url.pathname === "/full-search" || /^\/category\/[^/]+$/.test(url.pathname))) return url.pathname + url.search;
  } catch { /* Referrer policy may hide the source. */ }
  return null;
}

// Strip all unrelated URL parameters when offering broader results from a 404 page.
export function recoveryDestinations(last: string | null) {
  const results = [{ href: "/full-search", label: "Bütün elanlar" }];
  if (last && /^\/category\/[^/?#]+(?:\?|$)/.test(last)) return [{ href: last, label: "Son axtarışa qayıt" }, ...results];
  if (!last || !/^\/full-search(?:\?|$)/.test(last) || last === "/full-search") return results;
  const params = new URLSearchParams(last.split("?")[1]);
  const category = params.get("category");
  const term = params.get("title")?.trim();
  if (category && /^[1-9]\d{0,8}$/.test(category)) results.unshift({ href: "/full-search?category=" + category, label: "Eyni kateqoriyada axtar" });
  if (term && term.length <= 120) results.unshift({ href: "/full-search?" + new URLSearchParams({ title: term }), label: "Digər kateqoriyalarda axtar" });
  return [{ href: last, label: "Son axtarışa qayıt" }, ...results.filter(row => row.href !== last)];
}
