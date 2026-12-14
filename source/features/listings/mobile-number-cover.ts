import { localMobileNumberText, type MobileNumber } from "./mobile-numbers";

export async function createMobileNumberCover(number: MobileNumber): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 620;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");

  const surface = context.createLinearGradient(0, 0, 1000, 620);
  surface.addColorStop(0, "#fff5f6");
  surface.addColorStop(1, "#faf8fa");
  context.fillStyle = surface;
  context.fillRect(0, 0, 1000, 620);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = '600 108px "Axtar Geist", Arial, sans-serif';
  context.fillStyle = "#171a22";
  context.fillText(localMobileNumberText(number), 500, 310, 870);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");
  return new File([blob], `994${number.prefix}${number.digits}.png`, { type: blob.type });
}
