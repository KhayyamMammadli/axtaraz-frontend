import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import type { Ownership } from "./api";

export async function getOwnershipById(id: string, signal?: AbortSignal): Promise<Ownership | null> {
  if (!/^[1-9]\d*$/.test(id)) return null;
  const response = await fetch(`${AXTAR_API_BASE_URL}ownerships/${id}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 },
    signal: signal ?? AbortSignal.timeout(12000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Biznes məlumatları yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false) return null;
  if (!Number.isInteger(payload.id) || String(payload.id) !== id || typeof payload.title !== "string") throw new Error("Biznes API cavabı düzgün deyil.");
  return payload as Ownership;
}
