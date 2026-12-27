import { businessMenuLabels } from "./create-fields";

export const socialLabels = {
  instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", x: "X",
  telegram: "Telegram", linkedin: "LinkedIn", tiktok: "TikTok",
} as const;
export type Network = keyof typeof socialLabels;
export const menuLabels: Record<string, string> = { ...businessMenuLabels };
