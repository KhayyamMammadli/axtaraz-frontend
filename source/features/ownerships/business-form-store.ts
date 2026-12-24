import type { LocalDraft } from "./business-form";
import type { TrialDraft } from "./package-trial-data";

// IndexedDB retains File objects across page loads. Object URLs only live in the editor.
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("axtar-business-drafts", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("forms");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Brauzerin yaddaşı açılmadı."));
  });
}

async function transaction<T>(key: string, draft?: T | null) {
  const db = await database();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction("forms", draft === undefined ? "readonly" : "readwrite");
      const store = tx.objectStore("forms");
      const request = draft === undefined ? store.get(key) : undefined;
      if (draft === null) store.delete(key);
      else if (draft !== undefined) store.put(draft, key);
      tx.oncomplete = () => resolve(draft ?? request?.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const loadForm = (key: string) => transaction<LocalDraft>(key);
export const saveForm = (key: string, draft: LocalDraft) => transaction(key, draft);

export const loadTrial = (scope: string) => transaction<unknown>("trial:v1:" + scope);
export const saveTrial = (scope: string, draft: TrialDraft | null) =>
  transaction("trial:v1:" + scope, draft);

// Keep the original draft key intact. Additional businesses each get a separate
// ID in the current account's namespace. Never accept a storage key from a URL.
export const trialScope = (customerId?: number) => customerId ? "customer:" + customerId : "guest";
export const isDraftId = (id: string) => /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
export const draftScope = (scope: string, id: string) => scope + ":draft:" + id;

export type SavedDraft = { id: string; name: string; choice?: TrialDraft["choice"] };

export async function savedDrafts(scope: string) {
  const prefix = "trial:v1:" + draftScope(scope, "");
  const db = await database();
  try {
    return await new Promise<SavedDraft[]>((resolve, reject) => {
      const tx = db.transaction("forms");
      const cursor = tx.objectStore("forms").openCursor(IDBKeyRange.bound(prefix, prefix + "\uffff"));
      const items: SavedDraft[] = [];
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        const id = String(row.key).slice(prefix.length);
        const value = row.value as TrialDraft | null;
        if (isDraftId(id) && typeof value?.trial?.name === "string")
          items.push({ id, name: value.trial.name, choice: value.choice });
        row.continue();
      };
      tx.oncomplete = () => resolve(items);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
