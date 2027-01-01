// Zero-based video slot. Photos are uploaded separately; the first photo is
// always the fallback, even when a seller moves the video ahead of it.
export function videoIndex(photoCount: number, position = 1) {
  if (position === 0) return 0;
  return Math.max(1, Math.min(photoCount, Number.isInteger(position) ? position : 1));
}

export function mediaSlots<T>(photos: readonly T[], video?: { position?: number }) {
  const slots: (T | null)[] = [...photos];
  if (video) slots.splice(videoIndex(photos.length, video.position), 0, null);
  return slots;
}

export function mediaOrder<T>(slots: (T | null)[]) {
  const photos = slots.filter((item): item is T => item !== null);
  return { photos, position: videoIndex(photos.length, slots.indexOf(null)) };
}

// Deleting the cover is not a request to turn on automatic playback.
export function afterPhotoRemoval(position: number | undefined, removedSlot: number) {
  if (position === 0) return 0;
  const current = position ?? 1;
  return Math.max(1, current - Number(removedSlot < current));
}

// Legacy videos may only have the autoplay flag.
export function savedVideoPosition(video: { position?: number; autoplay?: boolean }) {
  if (typeof video.position === "number" && Number.isInteger(video.position) && video.position >= 0) return video.position;
  return video.autoplay === true ? 0 : 1;
}
