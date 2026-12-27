import { ownedCardBusiness } from "@/features/ownerships/profile-card-data";
import { uploadImage } from "@/features/uploads/upload-image";
import type { Picture } from "./article-editor";

// Recheck after image uploads. A cached menu selection is not proof of current access.
export async function confirmPostPublisher(id: number, signal?: AbortSignal) {
  if (!Number.isSafeInteger(id) || id <= 0 || signal?.aborted) return false;
  try {
    const timeout = AbortSignal.timeout(10000);
    const response = await fetch("/api/my/ownerships/" + id, {
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    const payload = response.ok && await response.json();
    return !signal?.aborted && response.ok && Boolean(ownedCardBusiness(id, payload));
  } catch {
    return false;
  }
}

type Upload = {
  traceId: string;
  signal: AbortSignal;
  pictures: readonly Picture[];
  progress: (picture: Picture, index: number) => void;
  remember: (picture: Picture) => void;
};

// The cover comes first, then inline pictures in article order, then the gallery.
// A retry may reuse files only inside the trace that accepted them.
export async function uploadPostPictures({ traceId, signal, pictures, progress, remember }: Upload) {
  const names: string[] = [];
  for (const [index, picture] of pictures.entries()) {
    signal.throwIfAborted();
    if (picture.uploadedTrace === traceId && picture.uploadedName) {
      names.push(picture.uploadedName);
      continue;
    }
    progress(picture, index);
    const uploadedName = await uploadImage(traceId, picture.file, signal);
    signal.throwIfAborted();
    remember({ ...picture, uploadedName, uploadedTrace: traceId });
    names.push(uploadedName);
  }
  return names;
}
