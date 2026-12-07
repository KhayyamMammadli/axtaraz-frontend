import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import type { Banner, BannerDevice, BannerPlacements } from "./types";

/* Server side calls of api.axtar.az Modules/Banner (the banners are managed in panel.axtar.az) */

const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined);

/** http(s) address or a path of the site; anything else (javascript:, data: ...) is dropped */
function safeLink(value: unknown): string | undefined {
  const link = text(value, 500);
  if (!link) return undefined;
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  try {
    return ["http:", "https:"].includes(new URL(link).protocol) ? link : undefined;
  } catch {
    return undefined;
  }
}

function httpsUrl(value: unknown, max: number): string | undefined {
  const url = text(value, max);
  if (!url) return undefined;
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

function imageUrl(value: unknown): string | undefined {
  const url = text(value, 1000);
  if (!url) return undefined;
  try {
    return ["http:", "https:"].includes(new URL(url).protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

function toBanner(payload: Record<string, unknown>): Banner | null {
  const id = Number(payload.id);
  if (!Number.isInteger(id) || id < 1) return null;
  const viewType = payload.view_type === "card" || payload.view_type === "iframe" ? payload.view_type : "image";
  const banner: Banner = {
    id,
    viewType,
    title: text(payload.title, 255),
    text: text(payload.text, 500),
    buttonText: text(payload.button_text, 60),
    link: safeLink(payload.link_url),
    bgColor: typeof payload.bg_color === "string" && /^#[0-9a-f]{3,8}$/i.test(payload.bg_color) ? payload.bg_color : undefined,
    image: imageUrl(payload.image),
    iframeUrl: httpsUrl(payload.iframe_url, 1000),
    iframeHeight: Number.isInteger(payload.iframe_height) && Number(payload.iframe_height) >= 30 && Number(payload.iframe_height) <= 2000 ? Number(payload.iframe_height) : undefined,
  };
  /* A banner that has nothing to draw is skipped */
  if (viewType === "image" && !banner.image) return null;
  if (viewType === "card" && !banner.title) return null;
  if (viewType === "iframe" && !banner.iframeUrl) return null;
  return banner;
}

/** GET {api}/banners: the active banners of the placements for the device, each placement in a random order */
export async function getBanners(device: BannerDevice, placements: string[]): Promise<BannerPlacements> {
  const params = new URLSearchParams({ device, placements: placements.join(",") });
  const response = await fetch(`${AXTAR_API_BASE_URL}banners?${params}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Bannerlər yüklənmədi.");
  const payload = await response.json();
  const source = payload?.data?.placements;
  const result: BannerPlacements = {};
  if (!source || typeof source !== "object") return result;
  for (const [key, value] of Object.entries(source as Record<string, Record<string, unknown>>)) {
    if (!placements.includes(key) || !value || !Array.isArray(value.banners)) continue;
    const banners = value.banners.map((item) => toBanner(item as Record<string, unknown>)).filter((item): item is Banner => !!item);
    if (!banners.length) continue;
    result[key] = {
      key,
      everyN: Number.isInteger(value.every_n) && Number(value.every_n) > 0 ? Number(value.every_n) : undefined,
      rotateSeconds: Number.isInteger(value.rotate_seconds) && Number(value.rotate_seconds) > 0 ? Number(value.rotate_seconds) : 0,
      banners,
    };
  }
  return result;
}

/** POST {api}/banners/views: the banners the visitor really saw */
export async function recordBannerViews(ids: number[]): Promise<void> {
  await fetch(`${AXTAR_API_BASE_URL}banners/views`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}

/** POST {api}/banners/{id}/click */
export async function recordBannerClick(id: number): Promise<void> {
  await fetch(`${AXTAR_API_BASE_URL}banners/${id}/click`, {
    method: "POST",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}
