import { accent, blush, classic, delicate, graphite, ink } from "./card-artwork";

export type CardData = {
  business: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  address: string;
  url: string;
  logo?: string;
  personalPhone?: string;
  website?: string;
  template?: "classic" | "graphite" | "blush";
  doubleSided?: boolean;
};

function contactText(value: string) {
  return value.trim().replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
}

// A folded line is at most 75 octets, counting the continuation space.
function foldLine(value: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const char of value) {
    const length = encoder.encode(char).length;
    if (bytes + length > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += char;
    bytes += length;
  }
  return result;
}

// A printed web address is independent of the stable destination in the QR code.
function websiteHost(raw?: string) {
  const value = raw?.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  if (!value || value.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value)) return "";
  return value.toLowerCase();
}

export function makeVCard(data: CardData): string {
  const full = data.name.trim() || data.business.trim();
  const parts = data.name.trim().split(/\s+/);
  const family = parts.length > 1 ? parts.pop()! : "";
  const website = websiteHost(data.website);
  const lines = [
    "BEGIN:VCARD", "VERSION:3.0",
    "FN:" + contactText(full),
    "N:" + contactText(family) + ";" + contactText(parts.join(" ")) + ";;;",
    data.business.trim() && "ORG:" + contactText(data.business),
    data.role.trim() && "TITLE:" + contactText(data.role),
    data.phone.trim() && "TEL;TYPE=WORK,VOICE:" + contactText(data.phone),
    (data.personalPhone && data.personalPhone.trim()) ? "TEL;TYPE=CELL,VOICE:" + contactText(data.personalPhone) : "",
    data.email.trim() && "EMAIL;TYPE=WORK,INTERNET:" + contactText(data.email),
    data.address.trim() && "ADR;TYPE=WORK:;;" + contactText(data.address) + ";;;;",
    data.url.trim() && "URL:" + data.url.replace(/[\r\n]/g, "").trim(),
    website && "URL;TYPE=WORK:https://" + website,
    "END:VCARD",
  ];
  return lines.filter(Boolean).map(foldLine).join("\r\n") + "\r\n";
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const failure = () => {
      clearTimeout(timer);
      reject(new Error("Şəkil yüklənmədi."));
    };
    const timer = setTimeout(failure, 3000);
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = failure;
    image.src = src;
  });
}

const muted = "#585f6b";
const serif = 'Georgia, "Times New Roman", serif';
const sans = '"Axtar Geist", Arial, sans-serif';

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, weight: number, color: string, family = sans, italic = false) {
  const chars = Array.from(text.trim().replace(/\s+/g, " "));
  let output = chars.join("");
  const minimum = Math.max(18, Math.floor(size * .68));
  do {
    ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
    if (ctx.measureText(output).width <= width) break;
  } while (--size >= minimum);
  while (chars.length && ctx.measureText(output).width > width) {
    chars.pop();
    output = chars.join("") + "…";
  }
  ctx.fillStyle = color;
  ctx.fillText(output, x, y);
}

const contactIcons = {
  phone: "M6 3H3Q1 3 2 7Q5 19 17 22Q21 23 21 20V17L16 15L13 17Q9 15 7 11L9 8L7 3Z",
  personalPhone: "M7 2H17Q19 2 19 4V20Q19 22 17 22H7Q5 22 5 20V4Q5 2 7 2ZM11 18H13",
  website: "M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12ZM2 12H22M12 2Q4 12 12 22Q20 12 12 2Z",
  email: "M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4ZM2 6L12 13L22 6",
  address: "M12 22Q4 15 4 10A8 8 0 1 1 20 10Q20 15 12 22ZM15 10A3 3 0 1 0 9 10A3 3 0 1 0 15 10",
};

type Context = CanvasRenderingContext2D;
type Logo = HTMLImageElement | null;

function mark(ctx: Context, logo: Logo, business: string, x: number, y: number, size: number, framed: boolean) {
  ctx.save();
  ctx.translate(x, y);
  if (framed || !logo) {
    ctx.fillStyle = framed ? "#fff" : blush;
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, size / 4);
    ctx.fill();
  }
  if (logo?.naturalWidth && logo.naturalHeight) {
    const scale = size * (framed ? .8 : 1) / Math.max(logo.naturalWidth, logo.naturalHeight);
    const w = logo.naturalWidth * scale;
    const h = logo.naturalHeight * scale;
    ctx.drawImage(logo, -w / 2, -h / 2, w, h);
  } else {
    ctx.textAlign = "center";
    const initial = Array.from(business.trim())[0] ?? "A";
    label(ctx, initial.toLocaleUpperCase("az"), 0, 2, size, Math.round(size * .54), 700, accent);
  }
  ctx.restore();
}

function contactRows(ctx: Context, data: CardData, left: number, color: string, secondary: string) {
  const contacts = { ...data, website: websiteHost(data.website) };
  const keys = (["address", "website", "email", "personalPhone", "phone"] as const)
    .filter(key => contacts[key]?.trim());
  let y = 426 + (keys.length - 1) * 23;
  for (const key of keys) {
    const value = contacts[key]!.trim();
    ctx.save();
    ctx.translate(left, y - 12);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.stroke(new Path2D(contactIcons[key]));
    ctx.restore();
    const number = value.replace(/^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/, "+994 $1 $2 $3 $4");
    const text = key === "personalPhone" ? number + "  ·  Şəxsi" : number;
    label(ctx, text, left + 42, y, 490, 25, 400, color);
    y -= 46;
  }
}

function profileCaption(data: CardData) {
  const host = new URL(data.url).hostname;
  return host === "axtar.az" ? host : "Sınaq · Yerli profil";
}

function drawBack(ctx: Context, data: CardData, logo: Logo) {
  const host = websiteHost(data.website) || profileCaption(data);
  if (data.template === "graphite") {
    graphite(ctx, true);
    mark(ctx, logo, data.business, 134, 126, 120, true);
    label(ctx, data.business, 72, 268, 640, 78, 650, "#fff");
    label(ctx, host, 75, 513, 484, 28, 400, "#eeeef1");
    return;
  }
  const floral = data.template === "blush";
  if (floral) delicate(ctx, true);
  else classic(ctx, true);
  ctx.textAlign = "center";
  mark(ctx, logo, data.business, 525, 190, 154, false);
  label(ctx, data.business, 525, 338, floral ? 638 : 830, 78, 400, ink, serif, floral);
  label(ctx, host, 525, floral ? 430 : 462, floral ? 496 : 780, 27, 400, muted);
}

function profileCode(ctx: Context, qr: HTMLImageElement, data: CardData, x: number, y: number, size: number) {
  const dark = data.template === "graphite";
  ctx.save();
  ctx.translate(x, y);
  const half = size / 2;
  // Preserve the SVG's white quiet zone and keep all artwork outside it.
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(-half - 3, -half - 3, size + 6, size + 6, dark ? 22 : data.template === "blush" ? 48 : 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, -half, -half, size, size);
  ctx.restore();
  ctx.textAlign = "center";
  label(ctx, "Biznes profili", 0, half + 36, size, 24, 550, dark ? "#fff" : ink);
  label(ctx, profileCaption(data), 0, half + 71, size, 20, 400, dark ? "#d8dbe1" : muted);
  ctx.restore();
}

function drawFront(ctx: Context, data: CardData, logo: Logo, qr: HTMLImageElement) {
  const dark = data.template === "graphite";
  const floral = data.template === "blush";
  const color = dark ? "#fff" : ink;
  const secondary = dark ? "#d8dbe1" : muted;
  const left = floral ? 446 : dark ? 68 : 84;
  if (dark) {
    graphite(ctx, false);
    profileCode(ctx, qr, data, 827, 274, 298);
  } else if (floral) {
    delicate(ctx, false);
    profileCode(ctx, qr, data, 199, 260, 274);
  } else {
    classic(ctx, false);
    profileCode(ctx, qr, data, 830, 258, 300);
  }
  const person = data.name.trim();
  const size = person ? 80 : 110;
  mark(ctx, logo, data.business, left + size / 2, person ? 97 : 116, size, dark);
  if (person) label(ctx, data.business, left + 98, 99, 430, 32, 600, color);
  const y = person && data.role.trim() ? 196 : 230;
  label(ctx, person || data.business, left, y, dark ? 576 : 530, dark ? 56 : 61,
    dark ? 650 : 400, color, dark ? sans : serif, floral);
  if (person) label(ctx, data.role, left, 254, 530, 28, 400, secondary);
  contactRows(ctx, data, left, color, secondary);
}

export async function drawCard(data: CardData, qrSvg: string, side: "front" | "back" = "front"): Promise<HTMLCanvasElement> {
  // Inline SVG inherits its namespace from HTML, standalone images require it explicitly.
  const svg = /<svg\b[^>]*\sxmlns=/.test(qrSvg) ? qrSvg : qrSvg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  const [qr, logo] = await Promise.all([
    side === "front" ? loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)) : null,
    data.logo ? loadImage(data.logo).catch(() => null) : null,
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1050;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Vizit kartı hazırlamaq mümkün olmadı.");
  ctx.textBaseline = "middle";
  if (qr) drawFront(ctx, data, logo, qr);
  else drawBack(ctx, data, logo);
  return canvas;
}

// Each face occupies its own 3.5 × 2 inch page at 300 dpi. Rasterizing preserves
// Azerbaijani characters and layout without embedding device-specific fonts.
export async function cardPdf(front: HTMLCanvasElement, back?: HTMLCanvasElement): Promise<Blob> {
  const pages = back ? [front, back] : [front];
  const chunks: BlobPart[] = [];
  const offsets: number[] = [];
  let size = 0;
  function add(part: string | Blob) {
    chunks.push(part);
    // Only ASCII PDF operators and binary image data are emitted.
    size += typeof part === "string" ? part.length : part.size;
  }
  function object(body: string, stream?: Blob | string) {
    offsets.push(size);
    add(`${offsets.length} 0 obj\n<< ${body} >>\n`);
    if (stream) {
      add("stream\n");
      add(stream);
      add("\nendstream\n");
    }
    add("endobj\n");
  }
  add("%PDF-1.4\n");
  object("/Type /Catalog /Pages 2 0 R");
  // Each page owns three consecutive objects: its dictionary, image and draw command.
  const kids = pages.map((_, i) => (3 + 3 * i) + " 0 R").join(" ");
  object(`/Type /Pages /Kids [${kids}] /Count ${pages.length}`);
  for (const canvas of pages) {
    const image = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob?.type === "image/jpeg" ? resolve(blob) :
        reject(new Error("Vizit kartının PDF faylı hazırlana bilmədi.")), "image/jpeg", .98);
    });
    const imageId = offsets.length + 2;
    object(`/Type /Page /Parent 2 0 R /MediaBox [0 0 252 144] /Resources << /XObject << /Card ${imageId} 0 R >> >> /Contents ${imageId + 1} 0 R`);
    object(`/Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size}`, image);
    const paint = "q 252 0 0 144 0 0 cm /Card Do Q";
    object("/Length " + paint.length, paint);
  }
  const xref = size;
  const count = offsets.length + 1;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (const offset of offsets) add(`${String(offset).padStart(10, "0")} 00000 n \n`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}
