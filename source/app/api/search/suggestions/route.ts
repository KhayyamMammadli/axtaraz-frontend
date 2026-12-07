import { NextResponse } from "next/server";
import { SEARCH_API_BASE_URL, searchHeaders } from "@/features/search/api";

const empty = { items: [], references: [], categories: [] };

/** Browser -> here -> search.axtar.az /search/suggestions, so the session token (httpOnly cookie) can be sent and the search is logged as site-suggest */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (!query) return NextResponse.json(empty);

  try {
    const response = await fetch(`${SEARCH_API_BASE_URL}search/suggestions?${new URLSearchParams({ q: query })}`, {
      headers: await searchHeaders("site-suggest"),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return NextResponse.json(empty, { status: 502 });

    // answer: { data: { data: [ads + highlight_title], reference_data: [{ id, title, highlight_title }], categories: [{ id, title, highlight_title }] }, success }
    const payload = await response.json();
    const body = payload?.data ?? {};
    const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);
    const items = list(body.data).slice(0, 5).map(item => ({
      id: item.id,
      slug: item.id_slug,
      title: item.title,
      highlight: item.highlight_title ?? item.title,
      price: item.price,
      image: item.image,
      category: (item.category as { title?: string } | null)?.title ?? "",
    }));
    const words = (value: unknown, limit: number) => list(value)
      .map(item => ({ id: Number(item.id), title: String(item.title ?? "").trim(), highlight: String(item.highlight_title ?? item.title ?? "") }))
      .filter((item, index, all) => item.title && all.findIndex(other => other.title.toLocaleLowerCase("az") === item.title.toLocaleLowerCase("az")) === index)
      .slice(0, limit);
    return NextResponse.json({ items, references: words(body.reference_data, 6), categories: words(body.categories, 5) });
  } catch {
    return NextResponse.json(empty, { status: 502 });
  }
}
