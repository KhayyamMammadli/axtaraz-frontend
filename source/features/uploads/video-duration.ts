export const DEFAULT_VIDEO_SECONDS = 120;
const EXTENDED_VIDEO_SECONDS = 180;
export type VideoLimit = typeof DEFAULT_VIDEO_SECONDS | typeof EXTENDED_VIDEO_SECONDS;

const extendedCategories = new Set([
  "3", "31", "79", "80", "81", "82", "83", "84", // All property categories, including legacy listings
  "57", "58", "61", "62", "64", // Cars, construction machinery, trucks, agricultural machinery and buses
]);

export function listingVideoLimit(category: string, topic?: string, fieldValues?: Record<number, string>): VideoLimit {
  // The other topics in these sections include bicycles and office supplies.
  const camper = category === "29" && topic === "campers";
  const industrialEquipment = category === "85" && fieldValues?.[84] === "4041"; // Avadanlıq kateqoriyası → Sənaye
  return extendedCategories.has(category) || camper || industrialEquipment
    ? EXTENDED_VIDEO_SECONDS
    : DEFAULT_VIDEO_SECONDS;
}

export function videoLimitError(seconds: number) {
  return `Bu bölmədə video ən çox ${seconds} saniyə ola bilər. Videonu qısaldın və ya başqa video seçin.`;
}
