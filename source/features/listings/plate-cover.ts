import { plateArtwork } from "./plate-artwork";
import { plateNumberText, type PlateLayout, type PlateNumber } from "./registration-plates";

/** Rasterize the same plate artwork shown in the listing preview. */
export async function createPlateCover(plate: PlateNumber, layout: PlateLayout = "long"): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 620;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");

  const artwork = plateArtwork(plate, layout);
  const image = new Image(artwork.width, artwork.height);
  image.src = `data:image/svg+xml,${encodeURIComponent(artwork.source)}`;
  await image.decode();

  context.fillStyle = "#f1f3f6";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const width = layout === "long" ? 780 : 620;
  const height = width * artwork.height / artwork.width;
  context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");
  return new File([blob], `${plateNumberText(plate)}.png`, { type: blob.type });
}
