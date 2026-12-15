import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { getSessionCustomer, sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { profileLogoSources, profileLogoUrl } from "@/features/auth/types";
import { authFailure, authHeaders } from "@/features/auth/upstream";
import { maxTempUploadBytes } from "@/features/uploads/image-file-name";

const imageHosts = new Set(["axtar.az", "api.axtar.az", "storage.axtar.az"]);

export async function GET(request: Request) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return new Response(null, { status: 401, headers: authHeaders });

  try {
    const customer = await getSessionCustomer();
    if (!customer) return new Response(null, { status: 401, headers: authHeaders });
    const logo = customer.logo && profileLogoUrl(customer.logo);
    if (!logo || new URL(logo).pathname.endsWith("/img/user/default.png")) {
      return new Response(null, { status: 404, headers: authHeaders });
    }
    const expected = new URL(request.url).searchParams.get("expected");
    if (expected && new URL(logo).pathname.split("/").at(-1) !== expected) {
      return new Response(null, { status: 409, headers: authHeaders });
    }

    const sources = profileLogoSources(logo).map(source => new URL(source))
      .filter(source => !source.username && !source.password && (source.protocol === "https:" && !source.port && imageHosts.has(source.hostname)
        // dev: the storage server of the local API (STORAGE_SERVER_DOMAIN=http://127.0.0.1:7050)
        || process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(source.hostname)));
    for (const source of sources) {
      try {
        const image = await fetch(source, {
          headers: source.hostname === "api.axtar.az" ? { Authorization: `Bearer ${token}` } : undefined,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(2500),
        });
        const type = image.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
        if (image.ok && image.body && /^image\/(jpeg|png|webp|gif|avif)$/.test(type)) {
          return new Response(image.body, { headers: {
            ...authHeaders,
            "Content-Type": type,
            "X-Content-Type-Options": "nosniff",
            "Cross-Origin-Resource-Policy": "same-origin",
          } });
        }
        await image.body?.cancel();
      } catch { /* Try the next first-party storage address. */ }
    }
    return new Response(null, { status: 404, headers: authHeaders });
  } catch {
    return new Response(null, { status: 502, headers: authHeaders });
  }
}

export async function POST(request: Request) {
  if (!trustedOrigin(request)) return authFailure(403, "Sorğu qəbul edilmədi.");
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return authFailure(401, "Hesabınıza daxil olun.");

  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof File) || !image.size || !["image/jpeg", "image/png"].includes(image.type)) {
    return authFailure(422, "JPG və ya PNG şəkil seçin.");
  }
  if (image.size > maxTempUploadBytes) return Response.json({ message: "Şəkil çox böyükdür." }, { status: 413, headers: authHeaders });

  const body = new FormData();
  body.set("image", image, image.name);
  try {
    const response = await fetch(new URL("profile/image", AXTAR_API_BASE_URL), {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    const payload = await response.json().catch(() => null);
    if (response.status === 413) return Response.json({ message: "Şəkil çox böyükdür. Daha kiçik JPG və ya PNG seçin." }, { status: 413, headers: authHeaders });
    if ((!response.ok || payload?.success === false) || (!payload && response.status !== 204)) {
      return authFailure(response.ok && !payload ? 502 : response.status, "Profil şəkli yüklənmədi.", payload);
    }

    const data = payload?.data;
    const logo = profileLogoUrl(data?.customer?.logo ?? data?.logo ?? payload?.logo)
      ?? (await getSessionCustomer())?.logo;
    if (!logo) throw new Error("Missing profile image");
    return Response.json({ success: true, logo }, { headers: authHeaders });
  } catch {
    return authFailure(502, "Profil şəkli yenilənmədi. Yenidən cəhd edin.");
  }
}
