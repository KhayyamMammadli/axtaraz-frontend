import { publicEndpoints } from "@/features/public-endpoints";

type Channel = "view" | "phone" | "whatsapp" | "telegram" | "message" | "email" | "website" | "follow" | "share" | "card"
  | "instagram" | "facebook" | "x" | "youtube" | "tiktok" | "linkedin";

const channels: Record<string, Channel> = {
  view: "view", click: "phone", reveal: "phone", download: "card",
  whatsapp: "whatsapp", telegram: "telegram", message: "message", email: "email", website: "website", follow: "follow", share: "share",
  Instagram: "instagram", LinkedIn: "linkedin", Facebook: "facebook", TikTok: "tiktok", YouTube: "youtube", X: "x",
};
export type ProfileEvent = keyof typeof channels;

const days = 30;
const storage = (id: number) => "axtar:ad-link:" + id;
export function linkCode(search: string) {
  const code = new URLSearchParams(search).get("r")?.toLowerCase() ?? "";
  return /^[a-z0-9]{8}$/.test(code) ? code : undefined;
}

/** Ad link the visitor came from: contacts made within 30 days still belong to it */
function savedCode(id: number) {
  try {
    const value = JSON.parse(localStorage.getItem(storage(id)) ?? "null");
    if (value?.until > Date.now()) return linkCode("r=" + value.code);
    localStorage.removeItem(storage(id));
  } catch { /* Without storage only this visit is known */ }
}

/** Counts a visit or a pressed button of the public page (POST ownerships/{id}/events). Never disturbs the visitor. */
export function sendProfileEvent(id: number, event: ProfileEvent) {
  const channel = channels[event];
  if (!channel || !Number.isSafeInteger(id) || id <= 0) return;
  const opened = linkCode(window.location.search);
  if (opened) {
    try { localStorage.setItem(storage(id), JSON.stringify({ code: opened, until: Date.now() + days * 86400000 })); }
    catch { /* see savedCode */ }
  }
  const code = opened ?? (channel === "view" ? undefined : savedCode(id));
  void fetch(publicEndpoints().api + "ownerships/" + id + "/events", {
    method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ channel, ...(code ? { r: code } : {}) }),
  }).catch(() => undefined);
}
