import { redirect } from "next/navigation";
import { photoTokenPattern } from "@/features/image-search/photo-search-api";

// Photo search results now live on /full-search?photo={token}; old links go there
export default async function Page({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (["title", "location", "metro", "category", "price_from", "price_to"].includes(key) && value !== undefined) {
      for (const entry of [value].flat()) query.append(key, entry);
    }
  }
  // Keep the search context without forwarding a malformed token.
  query.set("photo", photoTokenPattern.test(token) ? token : "invalid");
  redirect("/full-search?" + query);
}
