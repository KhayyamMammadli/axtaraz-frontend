const storageOrigin = "https://storage.axtar.az";
const maxThumbnailBytes = 2 * 1024 * 1024;

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!/^\/uploads\/products\/min\/\d{4}\/\d{2}\/\d{2}\/[a-zA-Z0-9_-]+\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(path)) {
    return new Response(null, { status: 400 });
  }

  try {
    const image = await fetch(new URL(path, storageOrigin), {
      redirect: "error",
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    const type = image.headers.get("content-type")?.split(";")[0];
    const length = Number(image.headers.get("content-length"));
    if (!image.ok || !type || !/^image\/(jpeg|png|webp|gif|avif|bmp)$/.test(type) || length <= 0 || length > maxThumbnailBytes) {
      await image.body?.cancel();
      return new Response(null, { status: 404 });
    }

    return new Response(image.body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
