import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFImage } from "pdf-lib";
import { money } from "./owner-workspace";
import type { Product, ReportRow } from "./shop-trial";
import { download } from "./shop-download";

const dark = rgb(0.09, 0.1, 0.14);
const muted = rgb(0.32, 0.36, 0.43);
const accent = rgb(1, 0.22, 0.3);
const amount = (n: number) => money(n).replace("₼", "AZN");

async function thumbnail(doc: PDFDocument, src?: string): Promise<PDFImage | undefined> {
  if (!src) return;
  try {
    const url = new URL(src, location.href);
    if (url.origin !== location.origin || !/^\/(img|images)\//.test(url.pathname)) return;
    const image = new Image();
    image.src = url.href;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 160, 160);
    const scale = 160 / Math.max(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.drawImage(image, (160 - w) / 2, (160 - h) / 2, w, h);
    return await doc.embedJpg(canvas.toDataURL("image/jpeg", 0.9));
  } catch { return; }
}

type Row = { heading: string; detail: string; amount: number; image?: string };

async function build(title: string, heading: string, rows: Row[], catalog: boolean) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const data = await fetch("/fonts/exports/Geist-Regular.ttf");
  if (!data.ok) throw new Error();
  const font = await doc.embedFont(await data.arrayBuffer(), { subset: true });
  const perPage = catalog ? 8 : 11;
  const chars = new Set(font.getCharacterSet());
  function fit(value: string, size: number, width: number) {
    const str = [...value.slice(0, 250)].map(ch => chars.has(ch.codePointAt(0)!) ? ch : " ").join("");
    if (font.widthOfTextAtSize(str, size) <= width) return str;
    let cut = str.length;
    while (cut && font.widthOfTextAtSize(str.slice(0, cut) + "…", size) > width) cut--;
    return str.slice(0, cut) + "…";
  }
  for (let offset = 0; offset < rows.length; offset += perPage) {
    const page = doc.addPage([595, 842]);
    const print = (text: string, x: number, y: number, size = 12, color = dark) => page.drawText(text, { x, y, font, size, color });
    print("Axtar.az", 36, 793, 16, accent);
    print("Sınaq   /   " + heading, 335, 793, 12, muted);
    print(fit(title, 21, 510), 36, 746, 21);
    for (const [i, row] of rows.slice(offset, offset + perPage).entries()) {
      const y = 716 - i * (catalog ? 81 : 59);
      page.drawLine({ start: { x: 36, y }, end: { x: 559, y }, thickness: 0.55, color: rgb(.85, .87, .9) });
      const img = catalog && await thumbnail(doc, row.image);
      if (img) page.drawImage(img, { x: 36, y: y - 72, width: 64, height: 64 });
      else if (catalog) print(String(offset + i + 1).padStart(2, "0"), 47, y - 44, 17, muted);
      const x = catalog ? 114 : 36;
      const top = y - (catalog ? 34 : 23);
      const value = amount(row.amount);
      const right = 559 - font.widthOfTextAtSize(value, 12);
      print(fit(row.heading, 13, right - x - 14), x, top, 13);
      print(fit(row.detail, 10, 555 - x), x, top - 19, 10, muted);
      print(value, right, top);
    }
    print(String(offset / perPage + 1) + " / " + Math.ceil(rows.length / perPage), 510, 30, 10, muted);
  }
  download(await doc.save(), catalog ? "sinaq-kataloq.pdf" : "sinaq-hesabati.pdf");
}
export function productPdf(title: string, items: Product[]) {
  return build(title, "Məhsul kataloqu", items.filter(p => p.stock > 0).map(p => ({
    heading: p.title, detail: p.sku, amount: p.price, image: p.image,
  })), true);
}
export function reportPdf(title: string, rows: ReportRow[]) {
  return build(title, "Satış hesabatı", [...rows.map(r => ({
    heading: r.name, detail: [r.date, r.label, r.status, r.branch].filter(Boolean).join("   ·   "), amount: r.amount,
  })), { heading: "Yekun", detail: "Geri qaytarmalar çıxılıb", amount: rows.reduce((sum, r) => sum + r.amount, 0) }], false);
}
