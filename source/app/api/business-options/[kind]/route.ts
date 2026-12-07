import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const path = kind === "ownership-create" ? "/ownerships/options" : (kind === "categories" || kind === "product-categories" || kind === "category-tree") ? "/categories" : kind === "cities" ? "/places/cities" : null;
  if (!path) return Response.json({ message: "Sorğu düzgün deyil." }, { status: 404 });
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}${path.slice(1)}`, { headers: { Accept: "application/json" }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("Options request failed");
    const payload = await response.json();
    if (kind === "ownership-create") {
      const data = payload.data;
      const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object");
      if (payload.success !== true || !data ||
          !Array.isArray(data.templates) || !data.templates.length || !data.templates.every((value: unknown) => typeof value === "string") ||
          !Array.isArray(data.menu_links) || !data.menu_links.every((value: unknown) => typeof value === "string") ||
          !Array.isArray(data.week_days) || !data.week_days.every((day: unknown) => isRecord(day) && Number.isInteger(day.id) && typeof day.name === "string") ||
          !Array.isArray(data.categories) || !data.categories.every((item: unknown) => isRecord(item) && Number.isInteger(item.id) && typeof item.title === "string")) {
        throw new Error("Invalid ownership form options");
      }
      return Response.json({ success: true, data: {
        templates: data.templates,
        menu_links: data.menu_links,
        week_days: data.week_days,
        categories: data.categories.map(({ id, title }: { id: number; title: string }) => ({ id, title })),
      } });
    }
    if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Invalid options response");
    type Category = { id: number; title: string; children?: Category[] };
    function leaves(items: Category[], prefix = ""): { id: number; title: string }[] {
      return items.flatMap(item => {
        const title = prefix ? `${prefix} / ${item.title}` : item.title;
        return item.children?.length ? leaves(item.children, title) : [{ id: item.id, title }];
      });
    }
    if (kind === "category-tree") {
      function clean(items: Category[]): Category[] {
        return items.map(item => {
          if (!item || !Number.isInteger(item.id) || item.id < 1 || typeof item.title !== "string" || (item.children !== undefined && !Array.isArray(item.children))) throw new Error("Invalid category");
          return { id: item.id, title: item.title, children: clean(item.children || []) };
        });
      }
      return Response.json({ success: true, data: clean(payload.data) });
    }
    const data = kind === "product-categories" ? leaves(payload.data) : payload.data.filter((item: { parent_id?: unknown }) => kind !== "categories" || item?.parent_id === null);
    if (!data.every((item: { id?: unknown; title?: unknown }) => item && Number.isInteger(item.id) && Number(item.id) > 0 && typeof item.title === "string" && item.title.trim())) throw new Error("Invalid option");
    return Response.json({ success: true, data: data.map((item: { id: number; title: string }) => ({ id: item.id, title: item.title })) });
  } catch {
    return Response.json({ message: kind === "ownership-create" ? "Biznes forması seçimləri yüklənmədi." : kind === "cities" ? "Şəhərlər yüklənmədi." : "Kateqoriyalar yüklənmədi." }, { status: 502 });
  }
}
