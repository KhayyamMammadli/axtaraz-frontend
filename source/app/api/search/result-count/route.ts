import { parseFilters, searchParamsRecord } from "@/features/search/filter-url";
import { getListingResults, listingSearchContext } from "@/features/search/listing-results";

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  if (searchParams.has("photo") || searchParams.size > 100 || searchParams.toString().length > 6_000) {
    return Response.json({ message: "Nəticə sayını hesablamaq mümkün olmadı." }, { status: 400 });
  }

  try {
    const params = searchParamsRecord(searchParams);
    const { term, locations, metros } = listingSearchContext(params);
    const { count } = await getListingResults(term, parseFilters(params), locations, { countOnly: true, metros, signal: request.signal });
    return Response.json({ count }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ message: "Nəticə sayı yüklənmədi." }, { status: 503 });
  }
}
