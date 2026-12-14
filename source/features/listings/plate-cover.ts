import { plateNumberText, type PlateNumber } from "./registration-plates";
import { plateTypeface } from "./plate-typeface";

/** A standard cover for the existing image upload API. The detail and card can render either layout. */
export async function createPlateCover(plate: PlateNumber): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 620;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");
  const family = plateTypeface.style.fontFamily;
  const numberFont = `600 103px ${family}`;
  // The generated image can be requested before the preview font finishes loading.
  await document.fonts.load(numberFont, `AZ${plate.region}${plate.series}${plate.serial}`).catch(() => []);

  context.fillStyle = "#f1f3f6";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const face = context.createLinearGradient(0, 230, 35, 390);
  face.addColorStop(0, "#ffffff");
  face.addColorStop(1, "#eceff1");
  context.beginPath();
  context.roundRect(124, 230, 752, 160, 14);
  context.fillStyle = face;
  context.fill();
  context.lineWidth = 5;
  context.strokeStyle = "#29333b";
  context.stroke();

  ["#009bd1", "#ed2939", "#00a551"].forEach((color, index) => {
    context.fillStyle = color;
    context.fillRect(156, 270 + index * 11, 66, 11);
  });
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(188, 286.5, 6, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = "#ed2939";
  context.beginPath();
  context.arc(191, 285.5, 5.5, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = "#fff";
  context.beginPath();
  for (let point = 0; point < 16; point++) {
    const angle = point * Math.PI / 8;
    const radius = point % 2 ? 1.8 : 4;
    context.lineTo(194 + radius * Math.cos(angle), 286.5 + radius * Math.sin(angle));
  }
  context.fill();

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#151a1d";
  context.font = `600 27px ${family}`;
  context.fillText("AZ", 189, 329);
  context.font = numberFont;
  context.fillText(plate.region, 322, 318, 185);
  context.fillText(plate.series, 510, 318, 174);
  context.fillText(plate.serial, 733, 318, 202);

  const image = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!image) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");
  return new File([image], `${plateNumberText(plate)}.png`, { type: image.type });
}
