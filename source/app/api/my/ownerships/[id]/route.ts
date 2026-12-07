import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";

const headers = { "Cache-Control": "no-store" };
const socialKeys = ["social_instagram", "social_facebook", "social_x", "social_telegram", "social_youtube"] as const;

async function token() {
  return (await cookies()).get(sessionCookie)?.value;
}

/** The business of the signed customer with its package and the listings dashboard (the API computes them) */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) return Response.json({ message: "Biznes nömrəsi düzgün deyil." }, { status: 400, headers });
  const bearer = await token();
  if (!bearer) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  try {
    const response = await fetch(new URL(`my/ownerships/${id}`, AXTAR_API_BASE_URL), {
      headers: { Accept: "application/json", Authorization: `Bearer ${bearer}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false || !payload?.data) {
      return Response.json({ message: payload?.message || "Biznes tapılmadı." }, { status: response.status === 404 ? 404 : 502, headers });
    }
    const item = payload.data;
    return Response.json({ success: true, data: {
      id: item.id, title: item.title, status: item.status, slogan: item.slogan, description: item.description,
      mobile_number: item.mobile_number, subdomain: item.subdomain, template: item.template, category: item.category?.title ?? null,
      active_menu_links: item.active_menu_links ?? [], work_days: item.work_days ?? [], socials: item.socials ?? {},
      main_image: item.main_image ?? null,
      package: item.package ?? null, listings: item.listings ?? null,
    } }, { headers });
  } catch {
    return Response.json({ message: "Biznes yüklənmədi. Yenidən cəhd edin." }, { status: 502, headers });
  }
}

/** Only the static content is sent on: the subdomain, category, template, images and package cannot change here */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) return Response.json({ message: "Biznes nömrəsi düzgün deyil." }, { status: 400, headers });
  const bearer = await token();
  if (!bearer) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  const data = await request.json().catch(() => null);
  const { title, mobile_number, slogan, description, work_days, active_menu_links } = data ?? {};
  if (typeof title !== "string" || !title.trim() || typeof slogan !== "string" || !slogan.trim() || typeof description !== "string" || !description.trim() ||
      typeof mobile_number !== "string" || !/^994\d{9}$/.test(mobile_number) ||
      !Array.isArray(work_days) || !work_days.length || !work_days.every(day => Number.isInteger(day) && day >= 1 && day <= 7) ||
      !Array.isArray(active_menu_links) || !active_menu_links.every(link => typeof link === "string") ||
      socialKeys.some(key => data[key] != null && typeof data[key] !== "string")) {
    return Response.json({ message: "Məlumatları yoxlayın." }, { status: 422, headers });
  }
  const body = JSON.stringify({
    title: title.trim(), mobile_number, slogan: slogan.trim(), description: description.trim(), work_days, active_menu_links,
    ...Object.fromEntries(socialKeys.map(key => [key, typeof data[key] === "string" && data[key].trim() ? data[key].trim() : null])),
  });
  try {
    const response = await fetch(new URL(`my/ownerships/${id}`, AXTAR_API_BASE_URL), {
      method: "PUT", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${bearer}` },
      body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json().catch(() => null);
    if (response.ok && payload && payload.success !== false) return Response.json({ success: true }, { headers });
    const details = payload?.errors && typeof payload.errors === "object"
      ? [...new Set(Object.values(payload.errors).flat().filter((value): value is string => typeof value === "string" && Boolean(value.trim())))].join("\n")
      : undefined;
    const status = [400, 401, 403, 404, 409, 422, 429].includes(response.status) ? response.status : 502;
    return Response.json({ message: details || payload?.message || "Biznes yenilənmədi. Yenidən cəhd edin." }, { status, headers });
  } catch {
    return Response.json({ message: "Biznes yenilənmədi. Yenidən cəhd edin." }, { status: 502, headers });
  }
}
