import { PHOTO_SEARCH_API_URL, photoTokenPattern } from "@/features/image-search/photo-search-api";

// The photo of a saved search (api keeps it for a day)
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!photoTokenPattern.test(token)) return new Response(null, { status: 404 });
  try {
    const response = await fetch(`${PHOTO_SEARCH_API_URL}/${token}/photo`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!response.ok) return new Response(null, { status: response.status === 404 ? 404 : 502 });
    return new Response(response.body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
