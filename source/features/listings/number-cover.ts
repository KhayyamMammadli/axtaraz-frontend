// Use the card background for the uploaded PNG, including in clients that only display images.
export async function numberCoverCanvas(kind: "mobile" | "plate") {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 620;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");

  const background = new Image();
  background.src = kind === "mobile" ? "/img/mobile-silk.svg" : "/img/plate-silver.svg";
  try {
    await background.decode();
    context.drawImage(background, 0, 0, canvas.width, canvas.height);
  } catch {
    // An unavailable decorative asset should not block publishing.
    context.fillStyle = kind === "mobile" ? "#fff2f3" : "#e7ebef";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  return context;
}

export async function numberCoverFile(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Nömrənin üz qabığı hazırlana bilmədi.");
  return new File([blob], name + ".png", { type: blob.type });
}
