/** Responsive type of the visitor; the panel banner of the type "all" is shown to every of them */
export const BANNER_DEVICES = ["desktop", "tablet", "mobile"] as const;
export type BannerDevice = (typeof BANNER_DEVICES)[number];

/** Placements the site renders (panel: Banners → Banner placements, the key column) */
export const BANNER_PLACEMENTS = ["home_feed", "list_feed", "web_side_left", "web_side_right", "announcement_inner"] as const;
export type BannerPlacementKey = (typeof BANNER_PLACEMENTS)[number];

export type Banner = {
  id: number;
  viewType: "image" | "card" | "iframe";
  title?: string;
  text?: string;
  buttonText?: string;
  link?: string;
  bgColor?: string;
  image?: string;
  iframeUrl?: string;
  iframeHeight?: number;
};

export type BannerPlacement = {
  key: string;
  /** Feed placements: a banner after every N ads */
  everyN?: number;
  /** The shown banner changes after this many seconds (0: only on a page load) */
  rotateSeconds: number;
  /** Already in a random order (new on every request) */
  banners: Banner[];
};

export type BannerPlacements = Partial<Record<string, BannerPlacement>>;

export function isBannerDevice(value: unknown): value is BannerDevice {
  return typeof value === "string" && (BANNER_DEVICES as readonly string[]).includes(value);
}

export function isBannerPlacement(value: unknown): value is BannerPlacementKey {
  return typeof value === "string" && (BANNER_PLACEMENTS as readonly string[]).includes(value);
}
