import { minTempImageBytes, maxTempImageBytes } from "@/features/uploads/image-file-name";

export const MAX_LISTING_PHOTOS = 40;

export function listingMediaCount(photos: number, hasVideo: boolean) {
  return [photos > 0 && `${photos} şəkil`, hasVideo && "1 video"].filter(Boolean).join(" · ");
}

export function selectListingPhotos(existing: number, files: FileList | File[]) {
  const accepted: File[] = [];
  const issues: string[] = [];
  for (const file of Array.from(files)) {
    if (existing + accepted.length >= MAX_LISTING_PHOTOS) {
      return { accepted, issues, overflow: true };
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      issues.push(`${file.name} — yalnız JPG və PNG qəbul edilir.`);
      continue;
    }
    if (file.size < minTempImageBytes || file.size > maxTempImageBytes) {
      issues.push(`${file.name} — 3 KB ilə 10 MB arasında şəkil seçin.`);
      continue;
    }
    accepted.push(file);
  }
  return { accepted, issues, overflow: false };
}
