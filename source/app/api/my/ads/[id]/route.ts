import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { validListingId } from "@/features/listings/edit-api";
import { isImageFileName } from "@/features/uploads/image-file-name";
import { videoIdPattern } from "@/features/uploads/video-proxy";

const headers = { "Cache-Control": "no-store" };

async function mutateListing(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const { id } = await params;
  if (!validListingId(id)) {
    return Response.json({ message: "Elan nömrəsi düzgün deyil." }, { status: 400, headers });
  }

  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });

  let body: string | undefined;
  const updating = request.method === "PUT";
  if (updating) {
    const data = await request.json().catch(() => null);
    const { category_id, city_id, title_product, description, price, trace_id, images, fields, subway_id, ownership_id, latitude, longitude, video_id, video_position, video_autoplay, video_remove, address, lost_at, estimated_at, reward_enabled, reward_amount } = data ?? {};
    if ((video_id != null && (typeof video_id !== "string" || !videoIdPattern.test(video_id))) ||
        [video_autoplay, video_remove].some(value => value != null && typeof value !== "boolean")) {
      return Response.json({ message: "Video məlumatını yoxlayın." }, { status: 422, headers });
    }
    if (!Number.isSafeInteger(category_id) || category_id < 1 || !Number.isSafeInteger(city_id) || city_id < 1 ||
        typeof title_product !== "string" || !title_product.trim() || typeof description !== "string" ||
        typeof price !== "number" || !Number.isFinite(price) || price < 0 ||
        typeof trace_id !== "string" || !/^[a-zA-Z0-9._-]{1,150}$/.test(trace_id) ||
        !Array.isArray(images) || !images.length || !images.every(isImageFileName) ||
        !Array.isArray(fields) || !fields.every(field => field && Number.isSafeInteger(field.field_id) &&
          field.field_id > 0 && typeof field.value === "string" && field.value.trim()) ||
        [subway_id, ownership_id].some(value => value != null && (!Number.isSafeInteger(value) || value < 1))) {
      return Response.json({ message: "Elanın məlumatlarını və şəkillərini yoxlayın." }, { status: 422, headers });
    }
    // Address (optional) and the fields of a lost ad: the API checks them by the stored type of the ad
    if ((address != null && (typeof address !== "string" || address.length > 500)) ||
        [lost_at, estimated_at].some(value => value != null && typeof value !== "string") ||
        (reward_enabled != null && typeof reward_enabled !== "boolean") ||
        (reward_amount != null && (typeof reward_amount !== "number" || !Number.isFinite(reward_amount)))) {
      return Response.json({ message: "Elanın ünvanını və itkin məlumatlarını yoxlayın." }, { status: 422, headers });
    }
    const hasCoordinates = latitude != null || longitude != null;
    if (hasCoordinates && (typeof latitude !== "number" || !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
        typeof longitude !== "number" || !Number.isFinite(longitude) || Math.abs(longitude) > 180)) {
      return Response.json({ message: "Elanın ünvanını yoxlayın." }, { status: 422, headers });
    }
    body = JSON.stringify({
      category_id, city_id, title_product, description, price, trace_id, images,
      fields: fields.map(({ field_id, value }) => ({ field_id, value })), subway_id, ownership_id,
      ...(video_id ? { video_id, video_position, video_autoplay: video_autoplay === true } : {}),
      ...(video_remove === true ? { video_remove: true } : {}),
      ...(hasCoordinates ? { latitude: latitude.toFixed(12), longitude: longitude.toFixed(12) } : {}),
      address: typeof address === "string" && address.trim() ? address.trim() : null,
      ...(lost_at != null ? { lost_at, estimated_at: estimated_at || null, reward_enabled: reward_enabled === true, ...(reward_enabled === true ? { reward_amount } : {}) } : {}),
    });
  }

  const failureMessage = updating ? "Elan yenilənmədi. Yenidən cəhd edin." : "Elan silinmədi. Yenidən cəhd edin.";
  try {
    const response = await fetch(new URL(`my/products/${id}`, AXTAR_API_BASE_URL), {
      method: request.method,
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (response.status === 204 || (response.ok && payload && payload.success !== false)) {
      return Response.json({ success: true }, { headers });
    }

    const details = payload?.errors && typeof payload.errors === "object"
      ? [...new Set(Object.values(payload.errors).flat().filter((value): value is string => typeof value === "string" && Boolean(value.trim())))].join("\n")
      : undefined;
    const status = response.ok && payload?.success === false ? 422
      : [400, 401, 403, 404, 409, 422, 429].includes(response.status) ? response.status : 502;
    return Response.json({ message: details || payload?.message || failureMessage }, { status, headers });
  } catch {
    return Response.json({ message: failureMessage }, { status: 502, headers });
  }
}

export { mutateListing as DELETE, mutateListing as PUT };
