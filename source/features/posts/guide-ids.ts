// Local editorial examples never share the positive ID space of published posts.
export const guideIds = { apartment: -101, photo: -102, washer: -103, course: -104 };
const ids = new Set(Object.values(guideIds));
export function isLocalGuideId(id: unknown): id is number {
  return process.env.NODE_ENV === "development" && typeof id === "number" && ids.has(id);
}
