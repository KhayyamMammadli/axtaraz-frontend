import { getPhotoSearch, photoTokenPattern } from "@/features/image-search/photo-search-api";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!photoTokenPattern.test(token)) return Response.json({ message: "Axtarış tapılmadı." }, { status: 404 });
  try {
    const result = await getPhotoSearch(token);
    return result ? Response.json(result) : Response.json({ message: "Axtarışın müddəti bitib." }, { status: 404 });
  } catch {
    return Response.json({ message: "Axtarış nəticəsi yüklənmədi." }, { status: 502 });
  }
}
