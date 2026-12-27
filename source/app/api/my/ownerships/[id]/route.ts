import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie } from "@/features/auth/server-session";
import { customerProxy } from "@/features/ownerships/customer-proxy";

const headers = { "Cache-Control": "no-store" };

async function token() {
  return (await cookies()).get(sessionCookie)?.value;
}

/** The API answers with the business itself (its fields next to "success"); an answer that has it in "data" is read too */
function businessOf(payload: Record<string, any> | null) {
  const item = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  return Number.isInteger(item?.id) ? item as Record<string, any> : null;
}

/** The business of the signed customer with its package and the listings dashboard (the API computes them) */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) return Response.json({ message: "Biznes nömrəsi düzgün deyil." }, { status: 400, headers });
  // The edit form of the owner: every field the API gives
  if (new URL(request.url).searchParams.get("view") === "edit") {
    const answer = await customerProxy(request, `my/ownerships/${id}`);
    if (!answer.ok) return answer;
    const record = businessOf(await answer.json());
    return record ? Response.json({ success: true, data: record }, { headers }) : Response.json({ message: "Biznes yüklənmədi. Yenidən cəhd edin." }, { status: 502, headers });
  }
  const bearer = await token();
  if (!bearer) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  try {
    const response = await fetch(new URL(`my/ownerships/${id}`, AXTAR_API_BASE_URL), {
      headers: { Accept: "application/json", Authorization: `Bearer ${bearer}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json().catch(() => null);
    const item = businessOf(payload);
    if (!response.ok || payload?.success === false || !item) {
      return Response.json({ message: payload?.message || "Biznes tapılmadı." }, { status: [401, 403, 404].includes(response.status) ? response.status : 502, headers });
    }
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

/** The API checks the fields and the pictures; the category, template and package cannot change here */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) return Response.json({ message: "Biznes nömrəsi düzgün deyil." }, { status: 400, headers });
  return customerProxy(request, `my/ownerships/${id}`);
}
