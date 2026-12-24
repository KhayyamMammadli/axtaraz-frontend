import { amountInCoins } from "./owner-workspace";
import type { Entry } from "./business-requests";
import { states, type Trial } from "./reservation-trial";
import { maxItems, type Shop, type Product } from "./shop-trial";

export type Mapping = { sku: string; title: string; price: string; stock: string; approval: string };
export const sheetKeys: Mapping = { sku: "kod", title: "ad", price: "qiymet", stock: "say", approval: "status" };
export const exampleFile = [
  { kod: "T-101", ad: "Qeyd dəftəri", qiymet: 5.5, say: 12, status: "təsdiq" },
  { kod: "T-102", ad: "Qələm dəsti", qiymet: 9, say: 8, status: "təsdiq" },
  { kod: "T-103", ad: "Masa təqvimi", qiymet: 15, say: 3, status: "qaralama" },
];
export type Source = Record<string, string | number | boolean>;
export const maxSourceBytes = 1024 * 1024;

function validSource(row: unknown): row is Source {
  if (!row || typeof row !== "object" || Array.isArray(row)) return false;
  const cells = Object.entries(row);
  return cells.length > 0 && cells.length <= 30 && cells.every(([key, value]) => {
    if (!key.trim() || key.length > 60) return false;
    if (typeof value === "string") return value.length <= 240;
    return typeof value === "boolean" || Number.isFinite(value);
  });
}

export function parseFile(text: string): Source[] {
  if (text.length > maxSourceBytes || new TextEncoder().encode(text).length > maxSourceBytes)
    throw new Error("1 MB-dək fayl seçin.");
  const rows: unknown = JSON.parse(text);
  if (!Array.isArray(rows) || !rows.length || rows.length > maxItems || !rows.every(validSource))
    throw new Error("Faylın quruluşunu yoxlayın.");
  return rows;
}

export function lastStockChange(shop: Shop, previous: ReadonlyMap<string, number>) {
  const times = new Map(previous);
  for (const sale of shop.sales) for (const line of sale.lines) {
    times.set(line.sku, Math.max(times.get(line.sku) ?? 0, sale.refunded ?? sale.at));
  }
  return times;
}

export type Mode = "add" | "stock";
export function preview(rows: Source[], mapping: Mapping, accepted: string, products: Product[], mode: Mode, timestamps: ReadonlyMap<string, number> = new Map(), now = Date.now()) {
  const required = mode === "add" ? Object.values(mapping) : [mapping.sku, mapping.stock, mapping.approval];
  if (!accepted.trim() || required.some(key => !key) || new Set(required).size !== required.length) return;
  if (required.some(key => !rows.some(row => Object.hasOwn(row, key)))) return;
  const normalized = (v: string) => v.trim().normalize().toLocaleLowerCase("az");
  const mapped = rows.map(row => {
    const read = (key: string) => Object.hasOwn(row, key) ? String(row[key]).trim() : "";
    return { updated: read("yenilenib"), sku: read(mapping.sku).toUpperCase(), title: read(mapping.title), rawStock: read(mapping.stock),
      price: amountInCoins(read(mapping.price)), approved: normalized(read(mapping.approval)) === normalized(accepted) };
  });
  const codes = new Map<string, number>();
  for (const row of mapped) if (row.approved) codes.set(row.sku, (codes.get(row.sku) ?? 0) + 1);
  const before = new Map(products.map(p => [p.sku, p]));
  const changes: Product[] = [];
  const revisions = new Map(timestamps);
  const results = mapped.map(({ updated, sku, title, rawStock, price, approved }) => {
    if (!approved) return { sku, note: "Təsdiqlənməyib" };
    if (!/^[A-Z0-9][A-Z0-9_-]{0,39}$/.test(sku) || !/^\d{1,5}$/.test(rawStock)) return { sku, note: "Kod və ya say yanlışdır" };
    if ((codes.get(sku) ?? 0) > 1) return { sku, note: "Faylda təkrar kod" };
    const item = before.get(sku);
    const stock = Number(rawStock);
    if (mode === "stock") {
      if (!item) return { sku, note: "Anbarda belə kod yoxdur" };
      const previous = timestamps.get(sku);
      const stamp = Date.parse(updated);
      if (updated && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d.*(Z|[+-]\d\d:\d\d)$/.test(updated) || !Number.isFinite(stamp) || stamp > now))
        return { sku, note: "Yenilənmə tarixini yoxlayın" };
      if (previous !== undefined && !updated) return { sku, note: "Yeni əməliyyat var. Faylda yenilənmə vaxtı lazımdır." };
      if (previous !== undefined && stamp <= previous) return { sku, note: "Köhnə məlumat · say saxlanıldı" };
      if (item.stock === stock) return { sku, note: "Say dəyişməyib" };
      revisions.set(sku, updated ? stamp : now);
      changes.push({ ...item, stock });
      return { sku, note: item.title + " · " + item.stock + " → " + stock + " ədəd" };
    }
    if (item) return { sku, note: "Artıq siyahıdadır" };
    if (!title || title.length > 120 || !price || price > 99999999) return { sku, note: "Ad və ya qiymət yanlışdır" };
    if (products.length + changes.length >= maxItems) return { sku, note: "Siyahı doludur" };
    changes.push({ sku, title, price, stock });
    return { sku, note: title + " · " + stock + " ədəd · " + (price / 100).toFixed(2).replace(".", ",") + " ₼" };
  });
  const after = new Map([...before, ...changes.map(item => [item.sku, item] as const)]);
  return { results, revisions, count: changes.length, products: [...after.values()] };
}

export type Transfer = { id: string; target: "Anbar" | "Müştərilər"; summary: string };
// Only trial references and line quantities leave the local screen. No free-text requests or personal details.
export function transfers(shop: Shop, trial: Trial, inquiries: Entry[]): Transfer[] {
  const messages: Transfer[] = inquiries.map(row => ({
    id: "Q-" + row.id, target: "Müştərilər", summary: row.kind === "call" ? "Geri zəng" : row.kind === "price" ? "Qiymət sorğusu" : "Müraciət",
  }));
  for (const order of trial.orders) {
    for (const event of order.history) messages.push({
      id: "X-" + order.id + "-" + event.status, target: "Müştərilər",
      summary: event.status === "pending" ? "Yeni qeydiyyat" : states[event.status],
    });
  }
  for (const sale of shop.sales) {
    const lines = sale.lines.map(line => line.sku + " × " + line.count).join(", ");
    messages.push({ id: "M-" + sale.id, target: "Anbar", summary: "Satıldı · " + lines });
    if (sale.refunded !== undefined) messages.push({ id: "R-" + sale.id, target: "Anbar", summary: "Geri qaytarıldı · " + lines });
  }
  return messages;
}
export function unsent(events: Transfer[], ledger: Transfer[]) {
  const seen = new Set(ledger.map(row => row.id));
  return events.filter(event => {
    if (seen.has(event.id)) return false;
    seen.add(event.id);
    return true;
  });
}
