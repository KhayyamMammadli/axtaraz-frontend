import type { VideoValue } from "@/features/uploads/video-field";
import type { EditableListing } from "./edit-api";
import type { Photo } from "./use-listing-photos";
import { readListingDraft, type ListingDraft } from "./listing-submission";
import { editorDraft, type EditorDraft } from "./listing-editor-draft";

type Media = {
  photos: { file?: File; existingName?: string }[];
  clip?: VideoValue["draftSource"];
  removed: boolean;
  position?: number;
  frame?: { file: File; time: number };
};

type Form = {
  draft: ListingDraft;
  expires: number;
  mediaId: string;
  editingTitle: boolean;
  uncertain: boolean;
};
export type StoredListing = Form & { media: Media };

export function draftExpiry(guest: boolean, now = Date.now()) {
  return now + (guest ? 7 : 30) * 86400000;
}

export function draftMedia(photos: Photo[], video: VideoValue): Media {
  const source = video.pending ?? video.draftSource;
  return {
    photos: photos.map(({ file, existingName }) => ({ file, existingName })),
    clip: source && {
      file: source.file, duration: source.duration, hasAudio: source.hasAudio,
      original: source.original, soundError: source.soundError,
    },
    frame: video.frame?.file && { file: video.frame.file, time: video.frame.time },
    removed: video.removed, position: video.position,
  };
}

export function recoverMedia({ photos, clip, frame, removed, position }: Media, listing?: EditableListing) {
  const pictures: Photo[] = [];
  for (const { file, existingName } of photos) {
    if (file instanceof File) {
      pictures.push({ id: crypto.randomUUID(), name: file.name, file, url: URL.createObjectURL(file) });
    } else {
      const saved = listing?.photos.find(photo => photo.filename === existingName);
      if (saved) pictures.push({ id: crypto.randomUUID(), name: saved.filename, existingName, url: saved.url });
    }
  }
  const video: VideoValue = {
    busy: false, removed, position,
    video: removed || clip ? null : listing?.video ?? null,
    pending: clip && { ...clip, url: URL.createObjectURL(clip.file) },
    frame: frame && { ...frame, url: URL.createObjectURL(frame.file) },
  };
  return { pictures, video };
}

// Update the text independently. Rewriting up to 40 photos and a video on every
// keystroke is expensive, especially on a phone. Both stores commit atomically.
let connection: Promise<IDBDatabase> | undefined;
function database() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("axtar-listing-drafts", 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore("forms").createIndex("expiry", "expires");
        open.result.createObjectStore("media");
      };
      open.onsuccess = () => {
        const db = open.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        db.onclose = () => { connection = undefined; };
        resolve(db);
      };
      open.onerror = () => reject(open.error);
      open.onblocked = () => reject(new Error("Yaddaş açılmadı"));
    });
    connection.catch(() => { connection = undefined; });
  }
  return connection;
}

async function transaction<T>(work: (forms: IDBObjectStore, media: IDBObjectStore) => () => T) {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(["forms", "media"], "readwrite");
    tx.onabort = () => reject(tx.error ?? new Error("Yazılmadı"));
    try {
      const result = work(tx.objectStore("forms"), tx.objectStore("media"));
      tx.oncomplete = () => resolve(result());
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

export async function loadListing(key: string) {
  const saved = await transaction((forms, media) => {
    const expired = forms.index("expiry").openKeyCursor(IDBKeyRange.upperBound(Date.now()));
    expired.onsuccess = () => {
      const row = expired.result;
      if (!row) return;
      forms.delete(row.primaryKey);
      media.delete(row.primaryKey);
      row.continue();
    };
    const form = forms.get(key);
    const files = media.get(key);
    return (): StoredListing | null => form.result && form.result.expires > Date.now()
      ? { ...form.result, media: files.result } : null;
  });
  if (!saved) return null;
  const draft = readListingDraft(JSON.stringify(saved.draft));
  if (!draft || !Array.isArray(saved.media?.photos)) throw new Error("Qaralama oxunmadı");
  return { ...saved, draft };
}

export function forgetListing(key: string) {
  return transaction((forms, media) => {
    forms.delete(key);
    media.delete(key);
    return () => undefined;
  });
}

export function saveListing(key: string, state: {
  draft: EditorDraft; guest: boolean; media: Media; mediaId: string; editingTitle: boolean;
  requestId?: string; uncertain?: boolean;
}, moveFrom?: string) {
  const record: Form = {
    draft: { ...editorDraft(state.draft), requestId: state.requestId },
    editingTitle: state.editingTitle, mediaId: state.mediaId,
    expires: draftExpiry(state.guest), uncertain: !!state.uncertain,
  };
  return transaction((forms, media) => {
    const previous = forms.get(key);
    previous.onsuccess = () => {
      if (previous.result?.mediaId !== record.mediaId) media.put(state.media, key);
      forms.put(record, key);
      if (moveFrom && moveFrom !== key) {
        forms.delete(moveFrom);
        media.delete(moveFrom);
      }
    };
    return () => undefined;
  });
}
