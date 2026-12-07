import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { isImageFileName, maxTempUploadBytes } from "@/features/uploads/image-file-name";
import { cookies } from "next/headers";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";

const uploadErrors: Record<number, { message: string; code: string }> = {
  401: { message: "Sessiyanın vaxtı bitib. Hesabınıza yenidən daxil olun.", code: "UPLOAD_UNAUTHENTICATED" },
  403: { message: "Şəkil serveri yükləməyə icazə vermədi.", code: "UPLOAD_FORBIDDEN" },
  404: { message: "Yükləmə sessiyası tapılmadı.", code: "UPLOAD_TRACE_NOT_FOUND" },
  413: { message: "Şəkil serverin qəbul etdiyi ölçüdən böyükdür. Daha kiçik şəkil seçin.", code: "UPLOAD_TOO_LARGE" },
  429: { message: "Çox yükləmə sorğusu göndərilib. Bir az sonra yenidən cəhd edin.", code: "UPLOAD_RATE_LIMIT" },
};

export async function POST(request: Request, { params }: { params: Promise<{ traceId: string }> }) {
  const headers = { "Cache-Control": "no-store" };
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  const { traceId } = await params;
  if (!/^[a-zA-Z0-9._-]{1,150}$/.test(traceId)) return Response.json({ message: "Yükləmə sessiyası düzgün deyil." }, { status: 400, headers });
  try {
    const form = await request.formData();
    const file = form.get("filex");
    if (!(file instanceof File) || !["image/jpeg", "image/png"].includes(file.type) || file.size === 0) return Response.json({ message: "JPG və ya PNG şəkil seçin." }, { status: 422, headers });
    if (file.size > maxTempUploadBytes) return Response.json(uploadErrors[413], { status: 413, headers });
    const body = new FormData();
    body.append("filex", file, file.name);
    const upstream = await fetch(`${AXTAR_API_BASE_URL}uploads/traces/${encodeURIComponent(traceId)}/files`, { method: "POST", headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, body, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(60000) });
    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || payload?.success === false || !payload) {
      const fallback = uploadErrors[upstream.status];
      const knownStatus = fallback !== undefined || [400, 422].includes(upstream.status);
      const status = upstream.ok ? (payload ? 422 : 502) : (knownStatus ? upstream.status : 502);
      if (!payload) console.error(`Image upload: upstream HTTP ${upstream.status} (${upstream.headers.get("content-type") ?? "no content type"})`);
      const details = payload?.errors && typeof payload.errors === "object"
        ? Object.values(payload.errors).flat().filter((value): value is string => typeof value === "string").join(" ")
        : "";
      return Response.json({
        message: details || payload?.message || fallback?.message || "Şəkil serveri yükləməni tamamlaya bilmədi. Yenidən cəhd edin.",
        code: fallback?.code ?? (payload ? "UPLOAD_REJECTED" : "UPLOAD_INVALID_RESPONSE"),
      }, { status, headers });
    }
    const name = payload.data?.file_name;
    if (!isImageFileName(name)) {
      console.error("Image upload: invalid filename response", { status: upstream.status, keys: Object.keys(payload.data ?? {}) });
      return Response.json({ message: "Şəkil serverindən fayl adı alınmadı.", code: "UPLOAD_INVALID_FILENAME" }, { status: 502, headers });
    }
    return Response.json({ success: true, data: { file_name: name } }, { status: 201, headers });
  } catch (error) {
    const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    console.error("Image upload request failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return Response.json({ message: timeout ? "Şəklin yüklənməsi vaxt limitini keçdi. Yenidən cəhd edin." : "Şəkil serveri ilə əlaqə qurulmadı. Yenidən cəhd edin.", code: timeout ? "UPLOAD_TIMEOUT" : "UPLOAD_CONNECTION_FAILED" }, { status: timeout ? 504 : 502, headers });
  }
}
