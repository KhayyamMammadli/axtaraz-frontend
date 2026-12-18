export const emptyPost = { title: "", short: "", category: "", subcategory: "", content: "" };
export type PostDraft = { data: typeof emptyPost; tags: string[]; business: string };

export function readPostDraft(raw: string | null): PostDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value?.data || Object.keys(emptyPost).some(key => typeof value.data[key] !== "string") ||
      typeof value.business !== "string" || !Array.isArray(value.tags) ||
      !value.tags.every((item: unknown) => typeof item === "string")) return null;
    return value;
  } catch { return null; }
}

export const guestKey = "axtar:post:v1:guest";
export const handoffKey = "axtar:post:continue";

export function saveDraft(storage: Pick<Storage, "setItem" | "removeItem">, key: string, draft: PostDraft) {
  if (Object.values(draft.data).some(Boolean) || draft.tags.length || draft.business) {
    storage.setItem(key, JSON.stringify(draft));
  } else storage.removeItem(key);
}

// Only the tab that explicitly initiated sign-in can hand a guest draft to an
// account. Never overwrite an existing private draft or import its business ID.
export function resumeGuest(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">, accountKey: string) {
  if (accountKey === guestKey || storage.getItem(handoffKey) !== "1") return null;
  const guest = readPostDraft(storage.getItem(guestKey));
  if (!guest || storage.getItem(accountKey)) return null;
  const value = { ...guest, business: "" };
  saveDraft(storage, accountKey, value);
  storage.removeItem(guestKey);
  storage.removeItem(handoffKey);
  return value;
}
