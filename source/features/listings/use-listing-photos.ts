import { useEffect, useRef, useState } from "react";
import { createPlateCover } from "./plate-cover";
import { createMobileNumberCover } from "./mobile-number-cover";
import { uploadImage } from "@/features/uploads/upload-image";
import { usePhotoRotation } from "@/features/uploads/photo-editor";
import type { EditableListing } from "./edit-api";
import { missingCopies, recordCopies } from "./listing-submission";
import type { ListingEditorValues } from "./listing-editor-draft";

export const MAX_LISTING_PHOTOS = 20;

type Photo = { id: string; url: string; name: string; file?: File; uploadedName?: string; uploadedTrace?: string; existingName?: string };

export function useListingPhotos(initialListing: EditableListing | undefined, submitting: boolean,
  setError: (message: string) => void, setNotice: (message: string) => void, onChange: () => void,
) {
  const copiedPhotos = useRef<{ traceId: string; names: Set<string> } | null>(null);
  const uploadedGeneratedCover = useRef<{ key: string; name: string } | null>(null);
  // The cover ("Ön şəkil") is always the picture at index 0: an existing listing opens with its cover moved to the front
  const [photos, setPhotos] = useState<Photo[]>(() => {
    const existing = initialListing?.photos.map((photo, index) => ({
      id: `existing-${index}`, url: photo.url, name: photo.filename, existingName: photo.filename,
    })) ?? [];
    const coverIndex = existing.findIndex(photo => photo.existingName === initialListing?.coverFilename);
    return coverIndex > 0 ? [existing[coverIndex], ...existing.filter((_, index) => index !== coverIndex)] : existing;
  });
  const photoRef = useRef<Photo[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => photoRef.current.forEach(photo => URL.revokeObjectURL(photo.url)), []);

  function replacePhotos(next: Photo[]) {
    onChange();
    photoRef.current = next;
    setPhotos(next);
  }

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const added: Photo[] = [];
    const issues: string[] = [];
    for (const file of Array.from(files)) {
      const tooLarge = file.size > 5 * 1024 * 1024;
      if (!["image/jpeg", "image/png"].includes(file.type) || tooLarge) {
        issues.push(`${file.name} — ${tooLarge ? "ölçü 5 MB-dan çoxdur" : "yalnız JPG və PNG qəbul edilir"}.`);
        continue;
      }
      if (photos.length + added.length >= MAX_LISTING_PHOTOS) {
        issues.push(`Maksimum ${MAX_LISTING_PHOTOS} şəkil əlavə edə bilərsiniz.`);
        break;
      }
      added.push({ id: crypto.randomUUID(), url: URL.createObjectURL(file), name: file.name, file });
    }
    if (added.length) replacePhotos([...photos, ...added]);
    setError(issues.join(" "));
  }

  const rotation = usePhotoRotation(photos, (original, updated) => {
    replacePhotos(photos.map(item => item.id === original.id ? updated : item));
    if (original.file) URL.revokeObjectURL(original.url);
  }, 5 * 1024 * 1024);
  function removePhoto(photo: Photo) {
    if (photo.file) URL.revokeObjectURL(photo.url);
    replacePhotos(photos.filter(item => item.id !== photo.id));
  }

  async function uploadPhotos(traceId: string, editor: ListingEditorValues, signal: AbortSignal) {
    const { draft: { data, plateLayout }, validPlate, mobileNumber, generatedNumberText } = editor;
    let coverPhoto: Omit<Photo, "url"> | undefined;
    if (validPlate || mobileNumber) {
      const key = `${traceId}:${data.category}:${generatedNumberText}:${validPlate ? plateLayout : ""}`;
      if (uploadedGeneratedCover.current?.key !== key) {
        setNotice("Nömrənin üz qabığı hazırlanır…");
        const cover = validPlate ? await createPlateCover(validPlate, plateLayout) : await createMobileNumberCover(mobileNumber!);
        signal.throwIfAborted();
        const name = await uploadImage(traceId, cover, signal);
        signal.throwIfAborted();
        uploadedGeneratedCover.current = { key, name };
      }
      coverPhoto = { id: key, name: generatedNumberText, uploadedName: uploadedGeneratedCover.current.name, uploadedTrace: traceId };
    }
    const photosToUpload = coverPhoto ? [coverPhoto] : photos;
    if (copiedPhotos.current?.traceId !== traceId) copiedPhotos.current = { traceId, names: new Set() };
    const pendingCopies = missingCopies(photosToUpload, copiedPhotos.current.names);
    if (initialListing && pendingCopies.length) {
      signal.throwIfAborted();
      setNotice("Elanın mövcud şəkilləri hazırlanır…");
      const response = await fetch(`/api/uploads/traces/${encodeURIComponent(traceId)}/self-files`, {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: initialListing.id, files: pendingCopies }),
      });
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.data?.added)) throw new Error(payload.message || "Mövcud şəkillər hazırlanmadı.");
      signal.throwIfAborted();
      const missingPhotos = recordCopies(pendingCopies, payload.data.added, copiedPhotos.current.names);
      if (missingPhotos.length) {
        throw new Error(`Köçürülmədi: ${missingPhotos.join(", ")}. Yenidən cəhd edin və ya yalnız həmin şəkilləri dəyişin.`);
      }
    }

    const images: string[] = [];
    for (const [index, photo] of photosToUpload.entries()) {
      signal.throwIfAborted();
      let name = photo.uploadedTrace === traceId ? photo.uploadedName : undefined;
      if (photo.existingName) {
        if (!copiedPhotos.current?.names.has(photo.existingName)) throw new Error(`${photo.name}: mövcud şəkil köçürülmədi.`);
        name = photo.existingName;
      }
      if (!name) {
        if (!photo.file) throw new Error("Şəkli yenidən seçin.");
        setNotice(`Şəkillər yüklənir: ${index+1}/${photosToUpload.length}`);
        try { name = await uploadImage(traceId, photo.file, signal); }
        catch (cause) { throw new Error(`${photo.name}: ${cause instanceof Error ? cause.message : "Şəkil yüklənmədi."}`); }
        signal.throwIfAborted();
        setPhotos(current => current.map(item => item.id === photo.id ? {...item, uploadedName: name, uploadedTrace: traceId} : item));
      }
      images.push(name);
    }
    // Sent in the order on the screen: images[0] is the cover
    return images;
  }

  return { photos, inputRef, addPhotos, removePhoto, rotation, replacePhotos, submitting, uploadPhotos };
}
