import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { ownerStatus } from "@/features/listings/listing-receipt";
import { isImageFileName } from "@/features/uploads/image-file-name";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { maxBusinessTraceFiles, subdomainPattern } from "./create-fields";
import { videoIdPattern } from "@/features/uploads/video-proxy";

export async function proxyBusinessCreate(request: Request, path: "/uploads/traces" | "/my/ownerships" | "/my/products") {
  const headers = { "Cache-Control": "no-store" };
  if (!trustedOrigin(request)) return NextResponse.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return NextResponse.json({ message: "Davam etmək üçün hesabınıza daxil olun." }, { status: 401, headers });
  try {
    let body: Record<string, unknown> | undefined;
    if (path !== "/uploads/traces") {
      try { const input: unknown = await request.json(); if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid body"); body = input as Record<string, unknown>; } catch { return NextResponse.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers }); }
      if (typeof body.trace_id !== "string" || !body.trace_id || typeof body[path === "/my/products" ? "title_product" : "title"] !== "string" || !String(body[path === "/my/products" ? "title_product" : "title"]).trim() || !Number.isInteger(body.category_id)) return NextResponse.json({ message: "Məlumatlar və trace ID tələb olunur." }, { status: 422, headers });
      if (path === "/my/products" && (!Number.isInteger(body.city_id) || typeof body.price !== "number" || !Number.isFinite(body.price) || body.price < 0 || !Array.isArray(body.images) || !body.images.length || !body.images.every(image => isImageFileName(image)))) return NextResponse.json({ message: "Elan məlumatlarını və yüklənmiş şəkilləri yoxlayın." }, { status: 422, headers });
      if (path === "/my/products" && (!Array.isArray(body.fields) || !body.fields.every(field => field && typeof field === "object" && Number.isInteger(field.field_id) && field.field_id > 0 && typeof field.value === "string" && field.value.trim()) || (body.ownership_id !== null && (!Number.isInteger(body.ownership_id) || Number(body.ownership_id) < 1)))) return NextResponse.json({message:"Əlavə xüsusiyyətləri və mağaza seçimini yoxlayın."},{status:422,headers});
      if (path === "/my/ownerships") {
        if (typeof body.subdomain !== "string" || !subdomainPattern.test(body.subdomain)) {
          return NextResponse.json({ message: "Düzgün subdomen daxil edin." }, { status: 422, headers });
        }
        const { main_image, cover_image, images } = body;
        if (!isImageFileName(main_image) || (cover_image != null && !isImageFileName(cover_image)) ||
            (images !== undefined && (!Array.isArray(images) || !images.length || !images.every(isImageFileName) ||
              images.length + (cover_image ? 2 : 1) > maxBusinessTraceFiles))) {
          return NextResponse.json({ message: "Loqo, örtük və qalereya şəkillərini yoxlayın." }, { status: 422, headers });
        }
      }
      if (path === "/my/products" && ((body.video_id != null && (typeof body.video_id !== "string" || !videoIdPattern.test(body.video_id))) || (body.video_autoplay != null && typeof body.video_autoplay !== "boolean"))) return NextResponse.json({ message: "Video məlumatını yoxlayın." }, { status: 422, headers });
      const allowed = path === "/my/products" ? ["category_id", "city_id", "subway_id", "description", "price", "ownership_id", "address", "longitude", "latitude", "title_product", "trace_id", "images", "fields", "apply_type", "apply_value", "video_id", "video_position", "video_autoplay", "ad_type", "lost_at", "estimated_at", "reward_enabled", "reward_amount"] : ["title", "mobile_number", "subdomain", "active_menu_links", "slogan", "category_id", "city_id", "subway_id", "description", "work_days", "template", "social_instagram", "social_facebook", "social_x", "social_telegram", "social_youtube", "social_linkedin", "social_tiktok", "email", "whatsapp", "website", "work_schedule", "address", "latitude", "longitude", "trace_id", "main_image", "cover_image", "images", "package_id"];
      const input = body;
      body = Object.fromEntries(allowed.filter(key => input[key] !== undefined).map(key => [key, input[key]]));
    }
    const submissionId = request.headers.get("Idempotency-Key");
    if (path === "/my/products" && body && submissionId && videoIdPattern.test(submissionId)) {
      body.submission_id = submissionId;
    }
    // Creating saves pictures and search indexes on the API: it gets more time than a plain request
    const upstream = await fetch(`${AXTAR_API_BASE_URL}${path.slice(1)}`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(path === "/uploads/traces" ? 20000 : 60000) });
    const text = await upstream.text();
    let payload: Record<string, any>;
    try { payload = JSON.parse(text); } catch {
      // An html error page of the API (500 / 502 of its web server): kept in the logs, the visitor gets a short message
      console.error(`[create-proxy] ${path}: API ${upstream.status}, not JSON: ${text.slice(0, 300)}`);
      return NextResponse.json({ success: false, message: `Server cavab vermədi (${upstream.status}). Bir az sonra yenidən cəhd edin.` }, { status: 502, headers });
    }
    if (upstream.status >= 500) console.error(`[create-proxy] ${path}: API ${upstream.status}: ${text.slice(0, 300)}`);
    if (!upstream.ok || payload.success === false) {
      const status = upstream.ok && payload.success === false ? 422 : [400, 401, 403, 409, 422, 429].includes(upstream.status) ? upstream.status : 502;
      return NextResponse.json({ success: false, message: typeof payload.message === "string" ? payload.message : "Sorğu tamamlanmadı. Yenidən cəhd edin.", errors: payload.errors }, { status, headers });
    }
    if (path === "/uploads/traces") {
      const trace = payload.data?.trace_id;
      if (typeof trace !== "string" || !trace) throw new Error("Invalid trace response");
      return NextResponse.json({ data: { trace_id: trace }, success: true }, { headers });
    }
    // Both legacy and nested API responses identify the listing or business being promoted.
    const createdId = payload.data?.id ?? payload.id;
    const status = path === "/my/products" ? ownerStatus(payload.data?.status ?? payload.status) : undefined;
    const data = Number.isSafeInteger(createdId) && createdId > 0 ? { id: createdId, status } : undefined;
    return NextResponse.json({ success: true, data }, { headers, status: 201 });
  } catch (error) {
    console.error(`[create-proxy] ${path}: ${error instanceof Error ? error.message : error}`);
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return NextResponse.json({ message: "Server vaxtında cavab vermədi. Göndərdiyiniz məlumat yadda saxlanmış ola bilər: təkrar göndərməzdən əvvəl hesabınızı yoxlayın." }, { status: 504, headers });
    }
    return NextResponse.json({ message: "Serverlə əlaqə qurulmadı. Yenidən cəhd edin." }, { status: 502, headers }); }
}
