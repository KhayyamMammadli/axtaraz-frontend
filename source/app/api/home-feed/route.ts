import { getHomeFeed, isFeedTab } from "@/features/home/feed-api";
import { ensureVisitor } from "@/features/home/visitor";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const tab = query.get("tab");
  const page = Number(query.get("page") || 1);
  if (!isFeedTab(tab) || !Number.isInteger(page) || page < 1 || page > 100) return Response.json({ message: "Sorğu düzgün deyil." }, { status: 400 });
  try {
    return Response.json(await getHomeFeed(tab, page, tab === "recommended" ? await ensureVisitor() : undefined));
  } catch {
    return Response.json({ message: "Elanlar yüklənmədi. Yenidən cəhd edin." }, { status: 502 });
  }
}
