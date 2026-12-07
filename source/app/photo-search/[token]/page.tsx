import { redirect } from "next/navigation";
import { photoTokenPattern } from "@/features/image-search/photo-search-api";

// Photo search results now live on /full-search?photo={token}; old links go there
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  redirect(photoTokenPattern.test(token) ? `/full-search?photo=${token}` : "/full-search");
}
