import { ownedCardBusiness } from "@/features/ownerships/profile-card-data";

// Recheck after image uploads. A cached menu selection is not proof of current access.
export async function confirmPostPublisher(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return false;
  try {
    const response = await fetch("/api/my/ownerships/" + id, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    return response.ok && Boolean(ownedCardBusiness(id, await response.json()));
  } catch {
    return false;
  }
}
