import type { Listing } from "../listings/data";
import { bakuDate } from "./business-time";
import { amountInCoins } from "./owner-workspace";
import { states, type Trial } from "./reservation-trial";

export type Product = { sku: string; title: string; price: number; stock: number; image?: string };
type Line = Pick<Product, "sku" | "title" | "price"> & { count: number };
type Sale = { branch?: string; id: number; at: number; lines: Line[]; total: number; refunded?: number };
export type Shop = { products: Product[]; cart: Line[]; sales: Sale[] };
export const emptyShop: Shop = { products: [], cart: [], sales: [] };
export const maxItems = 500;
export const exampleProducts: Product[] = [
  { sku: "A101", title: "Dana əti · 1 kq", stock: 8, price: 1800, image: "/img/product/product-1.jpg" },
  { sku: "A102", title: "Banan · 1 kq", stock: 12, price: 340, image: "/img/product/product-2.jpg" },
  { sku: "A103", title: "Quava · 1 kq", stock: 3, price: 1250, image: "/img/product/product-3.jpg" },
];

export function fromListings(catalog: Listing[]) {
  const items = new Map<string, Product>();
  for (const item of catalog) {
    if (item.adType && item.adType !== "offer") continue;
    const price = Math.round((item.priceAmount ?? 0) * 100);
    if (!Number.isSafeInteger(price) || price < 1 || price > 99999999 || !item.title.trim()) continue;
    const sku = "EL-" + item.id.toUpperCase();
    items.set(sku, { sku, title: item.title, price, stock: 0, image: item.image });
  }
  return [...items.values()];
}

export type SheetRow = { line: number; cells: string[] };
export const headers = ["Kod", "Məhsul", "Qiymət (₼)", "Say"];
export function reviewImport(rows: SheetRow[], existing: Product[]) {
  const known = new Set(existing.map(row => row.sku));
  return rows.map(({ line, cells }) => {
    const [sku = "", title = "", rawPrice = "", stock = ""] = cells.map(value => value.trim());
    const price = amountInCoins(rawPrice);
    const product = { sku: sku.toUpperCase(), title, price: price ?? 0, stock: Number(stock) };
    const errors: string[] = [];
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(sku)) errors.push("Kodu yoxlayın");
    if (known.has(product.sku)) errors.push("Kod təkrarlanır");
    if (!title || title.length > 120) errors.push("Ad 1–120 simvol olmalıdır");
    if (!price || price > 99999999) errors.push("Qiyməti yoxlayın");
    if (!/^\d{1,5}$/.test(stock)) errors.push("Say 0–99999 arası tam ədəd olmalıdır");
    known.add(product.sku);
    return { line, product, errors };
  });
}

export function bulkChange(items: Product[], selected: string[], mode: "discount" | "stock" | "price", value: string) {
  const amount = mode === "price" ? amountInCoins(value) : /^\d{1,5}$/.test(value) ? Number(value) : undefined;
  if (amount === undefined || (mode === "discount" && (amount < 1 || amount > 99)) ||
      (mode === "price" && (!amount || amount > 99999999))) return;
  const next = items.map(item => {
    if (!selected.includes(item.sku)) return item;
    if (mode === "stock") return { ...item, stock: amount };
    return { ...item, price: mode === "price" ? amount : Math.round(item.price * (100 - amount) / 100) };
  });
  if (next.some(item => !item.price)) return;
  return next;
}

export function quantity(shop: Shop, sku: string, count: number): Shop {
  const item = shop.products.find(row => row.sku === sku);
  if (!item || !Number.isInteger(count) || count < 0 || count > item.stock) return shop;
  const existing = shop.cart.find(row => row.sku === sku);
  if (existing && count) return { ...shop, cart: shop.cart.map(row => row === existing ? { ...row, count } : row) };
  const cart = shop.cart.filter(row => row.sku !== sku);
  if (count) cart.push({ sku, count, price: item.price, title: item.title });
  return { ...shop, cart };
}
export const basketTotal = (lines: Line[]) => lines.reduce((sum, line) => sum + line.price * line.count, 0);

export function basketIssue(shop: Shop) {
  if (!shop.cart.length) return "Səbət boşdur.";
  const seen = new Set<string>();
  for (const row of shop.cart) {
    if (seen.has(row.sku)) return "Məhsul təkrarlanır. Səbəti yeniləyin.";
    seen.add(row.sku);
    const item = shop.products.find(p => p.sku === row.sku);
    if (!item || !Number.isSafeInteger(item.stock) || !Number.isInteger(row.count) || row.count < 1 || row.count > item.stock)
      return "Məhsul sayı dəyişib. Səbəti yeniləyin.";
    if (!Number.isSafeInteger(item.price) || item.price <= 0 || item.price !== row.price) return "Qiymət dəyişib. Səbəti yeniləyib yeni məbləği yoxlayın.";
  }
}
export function refreshBasket(shop: Shop) {
  return shop.cart.reduce((current: Shop, row) => {
    const product = current.products.find(p => p.sku === row.sku);
    return product ? quantity(current, row.sku, Math.min(product.stock, row.count)) : current;
  }, { ...shop, cart: [] });
}

function adjust(items: Product[], lines: Line[], sign: 1 | -1) {
  return items.map(item => {
    const line = lines.find(r => r.sku === item.sku);
    return line ? { ...item, stock: item.stock + sign * line.count } : item;
  });
}
export function pay(shop: Shop, at: number, branch?: string): Shop {
  if (basketIssue(shop)) return shop;
  const sale = { branch: branch?.trim(), id: shop.sales.length + 1, at, total: basketTotal(shop.cart), lines: shop.cart };
  return { products: adjust(shop.products, sale.lines, -1), sales: [sale, ...shop.sales], cart: [] };
}
export function refund(shop: Shop, id: number, at: number): Shop {
  const sale = shop.sales.find(item => item.id === id);
  if (!sale || at < sale.at || sale.refunded !== undefined) return shop;
  return { ...shop, products: adjust(shop.products, sale.lines, 1),
    sales: shop.sales.map(row => row === sale ? { ...row, refunded: at } : row) };
}

export type ReportRow = { branch?: string; date: string; label: string; name: string; status: string; amount: number };
export function reportRows(trial: Trial, shop: Shop): ReportRow[] {
  const bookings = trial.orders.map(order => ({
    date: bakuDate(order.history.at(-1)!.at), label: "X-" + order.id,
    name: trial.slots.find(s => s.id === order.slot)?.title ?? "Xidmət",
    branch: trial.slots.find(s => s.id === order.slot)?.branch,
    status: states[order.status], amount: order.status === "done" ? order.total : 0,
  }));
  const payments = shop.sales.flatMap(sale => {
    const base = { branch: sale.branch, label: "M-" + sale.id, name: sale.lines.map(row => row.title + " × " + row.count).join(", ") };
    const paid = { ...base, date: bakuDate(sale.at), status: "Ödənildi", amount: sale.total };
    return sale.refunded === undefined ? [paid] : [paid, { ...base, date: bakuDate(sale.refunded), status: "Qaytarıldı", amount: -sale.total }];
  });
  return [...payments, ...bookings].sort((a, b) => b.date.localeCompare(a.date));
}

export function salesSummary(rows: ReportRow[]) {
  const summary = { services: 0, products: 0, refunds: 0, sales: 0, cancelled: 0, returned: 0, net: 0 };
  for (const row of rows) {
    if (row.status === states.cancelled) summary.cancelled++;
    if (row.status === states.done) { summary.services += row.amount; summary.sales++; }
    if (row.status === "Ödənildi") { summary.products += row.amount; summary.sales++; }
    if (row.status === "Qaytarıldı") { summary.refunds -= row.amount; summary.returned++; }
  }
  summary.net = summary.services + summary.products - summary.refunds;
  return summary;
}

export type Language = "az" | "ru" | "en";
export type Content = { title: string; slogan: string; description: string; address: string };
export function translated(source: Content, fields: Partial<Content>) {
  const result = { ...source };
  for (const k of Object.keys(source) as (keyof Content)[]) result[k] = fields[k]?.trim() || source[k];
  return result;
}
