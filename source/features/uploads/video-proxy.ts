import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";

const headers = { "Cache-Control": "no-store" };

/** The upload server takes about 1 MB per request: the browser sends a video in parts of 640 KB */
const maxChunkBytes = 900 * 1024;

export const videoIdPattern = /^[0-9a-f-]{36}$/i;

type VideoProxyOptions = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  /** Path after the API base url, e.g. `uploads/videos` */
  path: string;
  /** A part of the video (raw bytes) instead of a JSON body */
  chunk?: boolean;
  json?: boolean;
  /** Query string passed on (already validated by the caller) */
  query?: Record<string, string>;
};

const messages: Record<number, string> = {
  401: "Sessiyanın vaxtı bitib. Hesabınıza yenidən daxil olun.",
  403: "Video yükləməyə icazə verilmədi.",
  404: "Video tapılmadı.",
  409: "Videonun hissələri düzgün ardıcıllıqla göndərilmədi. Yenidən cəhd edin.",
  413: "Video serverin qəbul etdiyi ölçüdən böyükdür.",
  429: "Çox sorğu göndərilib. Bir az sonra yenidən cəhd edin.",
};

/** Passes a video request of the signed customer to the API (the token never reaches the browser) */
export async function proxyVideo(request: Request, options: VideoProxyOptions): Promise<Response> {
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });

  let body: BodyInit | undefined;
  const requestHeaders: Record<string, string> = { Accept: "application/json", Authorization: `Bearer ${token}` };
  if (options.chunk) {
    const bytes = await request.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > maxChunkBytes) {
      return Response.json({ message: "Videonun hissəsi düzgün deyil." }, { status: 422, headers });
    }
    body = bytes;
    requestHeaders["Content-Type"] = "application/octet-stream";
  } else if (options.json) {
    const data: unknown = await request.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return Response.json({ message: "Sorğu düzgün deyil." }, { status: 400, headers });
    }
    body = JSON.stringify(data);
    requestHeaders["Content-Type"] = "application/json";
  }

  const url = new URL(options.path, AXTAR_API_BASE_URL);
  for (const [key, value] of Object.entries(options.query ?? {})) url.searchParams.set(key, value);

  try {
    const upstream = await fetch(url, {
      method: options.method,
      headers: requestHeaders,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(60000),
    });
    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || !payload || payload.success === false) {
      const details = payload?.errors && typeof payload.errors === "object"
        ? [...new Set(Object.values(payload.errors).flat().filter((value): value is string => typeof value === "string" && Boolean(value.trim())))].join(" ")
        : "";
      const status = [400, 401, 403, 404, 409, 413, 422, 429].includes(upstream.status) ? upstream.status : 502;
      return Response.json({
        success: false,
        message: details || (typeof payload?.message === "string" && payload.message) || messages[status] || "Video serveri sorğunu tamamlaya bilmədi. Yenidən cəhd edin.",
      }, { status, headers });
    }
    return Response.json({ success: true, data: payload.data ?? null, message: payload.message }, { status: upstream.status === 201 ? 201 : 200, headers });
  } catch (error) {
    const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return Response.json({ message: timeout ? "Video serveri vaxtında cavab vermədi. Yenidən cəhd edin." : "Video serveri ilə əlaqə qurulmadı. Yenidən cəhd edin." }, { status: timeout ? 504 : 502, headers });
  }
}
