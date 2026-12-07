import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { validListingId } from "@/features/listings/edit-api";
import { isImageFileName } from "@/features/uploads/image-file-name";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request, { params }: { params: Promise<{ traceId: string }> }) {
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  const { traceId } = await params;
  const input = await request.json().catch(() => null);
  if (!/^[a-zA-Z0-9._-]{1,150}$/.test(traceId) || !validListingId(String(input?.id ?? ""))) {
    return Response.json({ message: "Elan və ya yükləmə sessiyası düzgün deyil." }, { status: 400, headers });
  }

  const fallback = "Elanın mövcud şəkilləri yükləmə sessiyasına köçürülmədi.";
  try {
    const response = await fetch(new URL(`uploads/traces/${encodeURIComponent(traceId)}/self-files`, AXTAR_API_BASE_URL), {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ target: "product", id: Number(input.id) }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) {
      const status = [400, 401, 403, 404, 409, 422, 429].includes(response.status) ? response.status : 502;
      return Response.json({ message: payload.message || fallback }, { status, headers });
    }
    const added = payload.data?.added;
    if (!Array.isArray(added) || !added.every(isImageFileName)) throw new Error("Invalid file list");
    return Response.json({ data: { added }, success: true }, { headers });
  } catch {
    return Response.json({ message: fallback }, { status: 502, headers });
  }
}
