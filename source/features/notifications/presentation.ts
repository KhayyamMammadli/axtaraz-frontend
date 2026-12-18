import { toMillis } from "@/features/realtime/penalty";

export function linkLabel(href: string) {
  const path = href.split("?")[0];
  if (/^\/(ad|product)\//.test(path)) return "Elana bax";
  if (path.startsWith("/ownerships/")) return "Biznesə bax";
  if (path.startsWith("/posts/") || path.startsWith("/post/")) return "Bloqu oxu";
  if (href.startsWith("/messages?view=support")) return "Müraciətə bax";
  if (path === "/messages") return "Mesajlara bax";
  if (path.startsWith("/account/")) return "Kabinetdə aç";
  if (path === "/full-search") return "Nəticələrə bax";
  return "Keçidi aç";
}

export function notificationDay(when: unknown) {
  const date = toMillis(when);
  return date == null ? "" : new Date(date).toLocaleDateString("az-AZ", {day:"numeric",month:"long",year:"numeric"});
}
