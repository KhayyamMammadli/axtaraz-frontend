import { PHOTO_SEARCH_API_URL, parsePhotoSearch } from "@/features/image-search/photo-search-api";

// The browser sends the (cropped, downscaled) photo here, api.axtar.az compares it with the vectors of the ad photos
// and saves the search; the answer is the token of the results page /photo-search/{token}
export async function POST(request: Request) {
  let photo: FormDataEntryValue | null;
  try {
    photo = (await request.formData()).get("photo");
  } catch {
    return Response.json({ message: "Şəkil oxunmadı." }, { status: 400 });
  }
  if (!(photo instanceof File) || !photo.type.startsWith("image/") || photo.size > 10 * 1024 * 1024) {
    return Response.json({ message: "Şəkil düzgün deyil." }, { status: 400 });
  }

  const body = new FormData();
  body.set("photo", photo, "photo.jpg");

  try {
    const response = await fetch(PHOTO_SEARCH_API_URL, {
      method: "POST",
      body,
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(String(response.status));
    const result = await parsePhotoSearch(await response.json());
    if (!result) throw new Error("bad answer");
    return Response.json({ token: result.token, total: result.items.length });
  } catch {
    return Response.json({ message: "Şəkil axtarışı hazırda işləmir. Yenidən cəhd edin." }, { status: 502 });
  }
}
