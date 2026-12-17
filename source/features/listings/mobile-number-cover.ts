import { numberCoverCanvas, numberCoverFile } from "./number-cover";
import { localMobileNumberText, type MobileNumber } from "./mobile-numbers";

export async function createMobileNumberCover(number: MobileNumber): Promise<File> {
  const context = await numberCoverCanvas("mobile");
  context.save();
  context.shadowColor = "#38162420";
  context.shadowBlur = 28;
  context.shadowOffsetY = 12;
  context.fillStyle = "#ffffffbf";
  context.beginPath();
  context.roundRect(50, 198, 900, 224, 44);
  context.fill();
  context.restore();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = '600 108px "Axtar Geist", Arial, sans-serif';
  context.fillStyle = "#171a22";
  context.fillText(localMobileNumberText(number), 500, 310, 870);

  return numberCoverFile(context.canvas, `994${number.prefix}${number.digits}`);
}
