import { numberCoverCanvas, numberCoverFile } from "./number-cover";
import { plateArtwork } from "./plate-artwork";
import { plateNumberText, type PlateLayout, type PlateNumber } from "./registration-plates";

/** Rasterize the same plate artwork shown in the listing preview. */
export async function createPlateCover(plate: PlateNumber, layout: PlateLayout = "long"): Promise<File> {
  const context = await numberCoverCanvas("plate");
  const { canvas } = context;
  const artwork = plateArtwork(plate, layout);
  const image = new Image(artwork.width, artwork.height);
  image.src = `data:image/svg+xml,${encodeURIComponent(artwork.source)}`;
  await image.decode();

  context.shadowColor = "#171a2238";
  context.shadowOffsetY = 14;
  context.shadowBlur = 23;
  const width = layout === "long" ? 780 : 620;
  const height = width * artwork.height / artwork.width;
  context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);

  return numberCoverFile(canvas, plateNumberText(plate));
}
