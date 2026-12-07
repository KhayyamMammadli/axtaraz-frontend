export type Customer = {
  id: number;
  name: string;
  last_name: string;
  full_name: string;
  email: string;
  mobile_number: string;
  logo: string | null;
  role: string;
  status: string;
  created_at: string;
};

export function profileLogoUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const path = value.trim();
    const url = new URL(path, /^\/?storage\//.test(path) ? "https://axtar.az" : "https://api.axtar.az");
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.hostname === "api.axtar.az" && url.pathname.startsWith("/storage/")) url.hostname = "axtar.az";
    // Local addresses (the dev API) are served over plain http: only real hosts are upgraded to https
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || /\.(localhost|test)$/.test(url.hostname);
    if (!local) url.protocol = "https:";
    return url.href;
  } catch { return null; }
}

export function profileLogoSources(value: string) {
  if (/^\/api\/auth\/profile\/image(?:\?|$)/.test(value)) return [value];
  const normalized = profileLogoUrl(value);
  if (!normalized) return [];

  const url = new URL(normalized);
  const path = url.pathname;
  if (!["axtar.az", "api.axtar.az", "storage.axtar.az"].includes(url.hostname) ||
      !/^\/(storage|uploads)\//.test(path)) return [normalized];
  const suffix = url.search;
  const assetPath = path.replace(/^\/storage(?=\/)/, "");
  return [...new Set([
    normalized,
    `https://storage.axtar.az${assetPath}${suffix}`,
    `https://api.axtar.az${path}${suffix}`,
    `https://axtar.az/storage${assetPath}${suffix}`,
  ])];
}

export function parseCustomer(value: unknown): Customer {
  if (!value || typeof value !== "object") throw new Error("Profil məlumatları düzgün deyil.");
  const data = value as Record<string, unknown>;
  if (!Number.isInteger(data.id) || typeof data.name !== "string") throw new Error("Profil məlumatları düzgün deyil.");
  const text = (key: string) => typeof data[key] === "string" ? data[key] as string : "";
  const logo = profileLogoUrl(data.logo);
  return { id: data.id as number, name: text("name"), last_name: text("last_name"), full_name: text("full_name") || [text("name"), text("last_name")].filter(Boolean).join(" "), email: text("email"), mobile_number: text("mobile_number"), logo, role: text("role"), status: String(data.status ?? ""), created_at: text("created_at") };
}
