/** Phone cameras give 4–12 MB photos while a post accepts 3 MB and an ad 5 MB: camera photos are reduced to fit all of them. */
const maxCameraBytes = 2.5 * 1024 * 1024;
const maxCameraSide = 2560;

function drawJpeg(source: CanvasImageSource, width: number, height: number, side: number, quality: number) {
  const scale = Math.min(1, side / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve(null);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
}

async function cameraJpeg(source: CanvasImageSource, width: number, height: number) {
  let blob: Blob | null = null;
  for (const [side, quality] of [[maxCameraSide, .88], [2048, .8], [1600, .75]]) {
    blob = await drawJpeg(source, width, height, side, quality);
    if (blob && blob.size <= maxCameraBytes) break;
  }
  return blob && new File([blob], `kamera-${Date.now()}.jpg`, { type: "image/jpeg" });
}

/** The current frame of the live camera */
export function photoFromVideo(video: HTMLVideoElement) {
  return cameraJpeg(video, video.videoWidth, video.videoHeight);
}

/** A photo of the phone's own camera app. A small JPG or PNG stays as it is; an unreadable one is left to the form's check. */
export async function fitCameraPhoto(file: File) {
  if (["image/jpeg", "image/png"].includes(file.type) && file.size <= maxCameraBytes) return file;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await cameraJpeg(image, image.naturalWidth, image.naturalHeight) ?? file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
