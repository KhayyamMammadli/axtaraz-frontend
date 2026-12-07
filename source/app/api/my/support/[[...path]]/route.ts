import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { messageMediaLimits } from "@/features/messages/media";
import { failureBody, failureStatus } from "@/features/realtime/proxy-failure";

const maxSubject = 200;
const maxText = 10000;

/**
 * Support tickets of the signed customer (api my/support):
 * GET  unread-count | tickets?page= | tickets/{ticket}
 * POST tickets {subject, text, image?} | tickets/{ticket}/messages {text, image?} | tickets/{ticket}/close
 * A request with an image is multipart; the image may be up to 15 MB.
 */
async function handle(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path?.join("/") || "";
  const method = request.method;
  const creating = path === "tickets";
  const replying = /^tickets\/[1-9]\d*\/messages$/.test(path);
  const allowed = method === "GET"
    ? /^(unread-count|tickets|tickets\/[1-9]\d*)$/.test(path)
    : method === "POST" && (creating || replying || /^tickets\/[1-9]\d*\/close$/.test(path));
  const headers = { "Cache-Control": "no-store" };
  if (!allowed) return Response.json({ message: "Sorğu düzgün deyil." }, { status: 404, headers });
  if (method !== "GET" && !trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Dəstəyə yazmaq üçün hesabınıza daxil olun." }, { status: 401, headers });

  let body: FormData | string | undefined;
  if (method === "POST" && (creating || replying)) {
    let subject: unknown, text: unknown, image: File | null = null;
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      if (Number(request.headers.get("content-length")) > messageMediaLimits.image + 64 * 1024) {
        return Response.json({ message: "Şəkil 15 MB-dan böyük ola bilməz." }, { status: 413, headers });
      }
      let form: FormData;
      try { form = await request.formData(); } catch { return Response.json({ message: "Müraciət faylı oxunmadı." }, { status: 400, headers }); }
      const file = form.get("image");
      if (form.getAll("image").length > 1 || typeof file === "string" || (file && file.size === 0)) {
        return Response.json({ message: "Şəkli yoxlayın." }, { status: 422, headers });
      }
      if (file && file.size > messageMediaLimits.image) {
        return Response.json({ message: "Şəkil 15 MB-dan böyük ola bilməz." }, { status: 422, headers });
      }
      image = file;
      subject = form.get("subject") ?? undefined;
      text = form.get("text") ?? "";
    } else {
      let input;
      try { input = await request.json(); } catch { return Response.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers }); }
      if (!input || typeof input !== "object") return Response.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers });
      subject = input.subject;
      text = input.text ?? "";
    }

    if (typeof text !== "string" || text.length > maxText ||
        (creating && (typeof subject !== "string" || !subject.trim() || subject.length > maxSubject || !text.trim())) ||
        (replying && !text.trim() && !image)) {
      return Response.json({ message: creating ? "Mövzunu və mesajı yoxlayın." : "Mesajı yoxlayın." }, { status: 422, headers });
    }
    const fields: Record<string, string> = { ...(creating ? { subject: (subject as string).trim() } : {}), text: text.trim() };
    if (image) {
      body = new FormData();
      for (const [key, value] of Object.entries(fields)) if (value) body.set(key, value);
      body.set("image", image);
    } else body = JSON.stringify(fields);
  }

  const url = new URL(`${AXTAR_API_BASE_URL}my/support/${path}`);
  const page = new URL(request.url).searchParams.get("page");
  if (page !== null) {
    if (!/^[1-9]\d{0,8}$/.test(page)) return Response.json({ message: "Səhifə düzgün deyil." }, { status: 400, headers });
    url.searchParams.set("page", page);
  }

  try {
    const upstream = await fetch(url, {
      method,
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...(typeof body === "string" ? { "Content-Type": "application/json" } : {}) },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(typeof body === "object" ? 90000 : 30000),
    });
    if (upstream.status === 204) return new Response(null, { status: 204, headers });
    const payload = await upstream.json();
    if (!upstream.ok || payload.success === false) {
      return Response.json(failureBody(payload, upstream.status, "Dəstək xidməti hazırda sorğunu tamamlaya bilmir."), { status: failureStatus(upstream), headers });
    }
    return Response.json(payload, { status: upstream.status === 201 ? 201 : 200, headers });
  } catch {
    return Response.json({ message: "Dəstək xidməti ilə əlaqə qurulmadı." }, { status: 502, headers });
  }
}

export { handle as GET, handle as POST };
