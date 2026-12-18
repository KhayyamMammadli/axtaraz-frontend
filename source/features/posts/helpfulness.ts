export function feedbackKey(postId: number, customerId?: number) {
  if (!Number.isSafeInteger(postId) || postId <= 0) return null;
  if (customerId !== undefined && (!Number.isSafeInteger(customerId) || customerId <= 0)) return null;
  return `axtar.post-helpful.v1:${customerId ?? "guest"}:${postId}`;
}

// A local preference, not an author-facing vote. One key per article and reader.
export function saveFeedback(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">, key: string, helpful: boolean) {
  if (helpful) storage.setItem(key, "1");
  else storage.removeItem(key);
  if ((storage.getItem(key) === "1") !== helpful) throw new Error("Seçim saxlanmadı.");
}
