import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

export type PageLayer = { type: string; content: Record<string, unknown> };
export type SitePage = {
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string | null;
  group: { title: string; slug: string } | null;
  tabs: { title: string; slug: string }[];
  layers: PageLayer[];
};

/** Page of the page builder (panel.axtar.az); null when it does not exist or is inactive */
export async function getSitePage(slug: string): Promise<SitePage | null> {
  try {
    const response = await fetch(new URL(`site-pages/${encodeURIComponent(slug)}`, AXTAR_API_BASE_URL), {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    return (await response.json())?.data ?? null;
  } catch {
    return null;
  }
}
