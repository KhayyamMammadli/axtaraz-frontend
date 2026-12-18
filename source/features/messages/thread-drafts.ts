// Memory only. Never put a message, attachment or support request in browser storage.
const drafts = new Map<string, string>();
const maxDrafts = 40;

// A listing can change ownership while its former recipient still has an unsent draft.
export function productDraftKey(customerId: number, productId: number, ownerId?: number) {
  return customerId + ":product-" + productId + (ownerId ? ":business-" + ownerId : "");
}

export function clearDrafts() {
  drafts.clear();
}

export function readDraft(key: string) {
  return drafts.get(key) || "";
}

export function saveDraft(key: string, value: string) {
  if (!key) return;
  drafts.delete(key);
  if (!value) return;
  if (drafts.size >= maxDrafts) drafts.delete(drafts.keys().next().value!);
  drafts.set(key, value);
}

export function matchInThread(value: string, query: string) {
  const term = query.trim().toLocaleLowerCase("az");
  return term ? value.toLocaleLowerCase("az").indexOf(term) : -1;
}
