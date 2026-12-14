import { mobileNumberGroups, type MobileNumber } from "./mobile-numbers";

export async function createMobileNumberCover(number: MobileNumber): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 620;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");

  context.fillStyle = "#f5f6f8";
  context.fillRect(0, 0, 1000, 620);
  context.beginPath();
  context.roundRect(86, 160, 828, 300, 34);
  context.fillStyle = "#fff";
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = "#e3e7ed";
  context.stroke();

  context.font = "600 26px Arial, sans-serif";
  context.textAlign = "center";
  context.fillStyle = "#95243a";
  context.fillText("Mobil nömrə", 500, 258);
  context.font = "700 70px Arial, sans-serif";
  context.fillStyle = "#202532";
  context.fillText(mobileNumberGroups(number).join("  "), 500, 362, 752);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");
  return new File([blob], `994${number.prefix}${number.digits}.png`, { type: blob.type });
}
