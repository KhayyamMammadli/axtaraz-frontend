export type Crop = { left: number; top: number; right: number; bottom: number };
export type CropHandle = "move" | "top-left" | "top-right" | "bottom-left" | "bottom-right";

export const fullCrop: Crop = { left: 0, top: 0, right: 1, bottom: 1 };
const minimum = 0.05;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function adjustCrop(crop: Crop, handle: CropHandle, dx: number, dy: number): Crop {
  if (handle === "move") {
    const x = clamp(dx, -crop.left, 1 - crop.right);
    const y = clamp(dy, -crop.top, 1 - crop.bottom);
    return { left: crop.left + x, right: crop.right + x, top: crop.top + y, bottom: crop.bottom + y };
  }

  return {
    left: handle.endsWith("left") ? clamp(crop.left + dx, 0, crop.right - minimum) : crop.left,
    right: handle.endsWith("right") ? clamp(crop.right + dx, crop.left + minimum, 1) : crop.right,
    top: handle.startsWith("top") ? clamp(crop.top + dy, 0, crop.bottom - minimum) : crop.top,
    bottom: handle.startsWith("bottom") ? clamp(crop.bottom + dy, crop.top + minimum, 1) : crop.bottom,
  };
}

export function isFullCrop(crop: Crop) {
  return crop.left === 0 && crop.top === 0 && crop.right === 1 && crop.bottom === 1;
}

export function cropPixels(crop: Crop, width: number, height: number) {
  const x = Math.floor(crop.left * width);
  const y = Math.floor(crop.top * height);
  return { x, y, width: Math.ceil(crop.right * width) - x, height: Math.ceil(crop.bottom * height) - y };
}
