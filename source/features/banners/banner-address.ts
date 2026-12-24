import { webAddress } from "../web-address";

export function bannerDestination(link: string | undefined) {
  if (!link) return;
  const internal = link.startsWith("/") && !link.startsWith("//");
  if (!internal && !/^https?:\/\//i.test(link)) return;
  if (!webAddress(link, internal ? "https://axtar.az" : undefined)) return;
  return { href: link, external: !internal };
}

export function frameAddress(value: string | undefined, currentHost: string) {
  const url = webAddress(value);
  if (!url || url.protocol !== "https:") return;
  const host = (name: string) => name.toLowerCase().replace(/\.$/, "");
  if (host(url.hostname) !== host(currentHost)) return url.href;
}
