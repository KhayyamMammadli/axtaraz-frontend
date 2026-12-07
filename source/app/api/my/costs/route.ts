import { proxyMy } from "@/features/payments/proxy";

export function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const params = new URLSearchParams();
  const kind = query.get("kind");
  if (kind === "user" || kind === "business") params.set("kind", kind);
  const page = Number(query.get("page"));
  if (Number.isInteger(page) && page > 1) params.set("page", String(page));
  return proxyMy(request, `my/costs${params.size ? `?${params}` : ""}`, { method: "GET", fallback: "Xərclər yüklənmədi. Yenidən cəhd edin." });
}
