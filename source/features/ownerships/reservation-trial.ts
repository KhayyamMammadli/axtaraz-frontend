import { bookingHours, type Business } from "./business-schedule";
import { bakuDate, bakuTimestamp } from "./business-time";

export const kinds = { meeting: "Görüş", group: "Qrupa qeydiyyat", table: "Masa" };
export const states = { pending: "Gözləyir", accepted: "Təsdiqləndi", done: "Tamamlandı", cancelled: "Ləğv edildi" };
export type Kind = keyof typeof kinds;
type Status = keyof typeof states;
export type Slot = {
  id: number; branch?: string; title: string; resource: string; kind: Kind; date: string; time: string;
  minutes: number; capacity: number; price: number;
};
export type Coupon = { code: string; percent: number; limit: number; expires: string };
export type Booking = {
  id: number; requestId?: string; slot: number; name: string; count: number; code: string; total: number;
  status: Status; history: { at: number; status: Status }[];
};
export type Trial = { slots: Slot[]; coupons: Coupon[]; orders: Booking[] };
export type Input = Pick<Booking, "requestId" | "slot" | "name" | "count" | "code">;
export const emptyTrial: Trial = { slots: [], coupons: [], orders: [] };
export function afterDays(days: number, now: number) {
  return bakuDate(now + 86400000 * days);
}

export function examples(now: number, business?: Business): Trial {
  const date = afterDays(1, now);
  const trial: Trial = { orders: [], coupons: [{ code: "YENI20", percent: 20, limit: 3, expires: afterDays(7, now) }],
    slots: [
      { id: 1, title: "Fərdi məsləhət", resource: "Nigar", kind: "meeting", date, time: "10:00", minutes: 30, capacity: 1, price: 2500 },
      { id: 2, title: "Satış təlimi", resource: "Təlim zalı", kind: "group", date, time: "14:00", minutes: 90, capacity: 6, price: 5000 },
      { id: 3, title: "İşgüzar görüş", resource: "Masa 4", kind: "table", date, time: "17:00", minutes: 60, capacity: 4, price: 0 },
    ] };
  if (business) {
    trial.slots = trial.slots.flatMap(slot => {
      for (let i = 1; i <= 14; i++) {
        const candidate = { ...slot, date: afterDays(i, now) };
        if (!bookingHours(business, candidate).issue) return [candidate];
      }
      return [];
    }).sort((a, b) => starts(a) - starts(b));
  }
  return trial;
}

const validInt = (n: number, min: number, max: number) => Number.isSafeInteger(n) && n >= min && n <= max;
const clean = (s: string) => s.trim().replace(/\s+/g, " ");
const resourceKey = (s: string) => clean(s).normalize().toLocaleLowerCase("az");
const codeKey = (s: string) => s.trim().toUpperCase();
export const starts = (s: Slot) => bakuTimestamp(s.date + "T" + s.time);
const ends = (s: Slot) => starts(s) + s.minutes * 60000;

export function addSlot(state: Trial, data: Omit<Slot, "id">, now: number, business?: Business) {
  const slot = { ...data, id: state.slots.length + 1, title: clean(data.title), resource: clean(data.resource) };
  if (!slot.title || !slot.resource) return "Xidmətin adını yazın və əməkdaşı və ya yeri qeyd edin.";
  if (!(starts(slot) > now))
    return "Qarşıdakı gün və saatı seçin.";
  if (!validInt(slot.capacity, 1, 500) || (slot.kind === "meeting" && slot.capacity !== 1)) return "Yer sayını yoxlayın.";
  if (!validInt(slot.minutes, 1, 720) || !validInt(slot.price, 0, 99999999)) return "Müddəti və qiyməti yoxlayın.";
  const { issue } = bookingHours(business, slot);
  if (issue) return issue;
  if (state.slots.some(s => resourceKey(s.resource) === resourceKey(slot.resource) && starts(s) < ends(slot) && ends(s) > starts(slot)))
    return "Bu vaxt həmin əməkdaş və ya yer artıq məşğuldur.";
  return { ...state, slots: [...state.slots, slot].sort((a, b) => starts(a) - starts(b)) };
}

export function addCoupon(state: Trial, coupon: Coupon, now: number) {
  const code = codeKey(coupon.code);
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return "Kod üçün 3–20 latın hərfi, rəqəm və ya defis yazın.";
  if (state.coupons.some(item => item.code === code)) return "Bu kod artıq var.";
  if (!validInt(coupon.percent, 1, 100) || !validInt(coupon.limit, 1, 9999)) return "Endirimi və istifadə sayını yoxlayın.";
  if (!Number.isFinite(bakuTimestamp(coupon.expires + "T12:00")) || coupon.expires < bakuDate(now)) return "Kodun bitmə tarixini yoxlayın.";
  return { ...state, coupons: [{ ...coupon, code }, ...state.coupons] };
}
export function used(state: Trial, code: string) {
  return state.orders.filter(order => order.status !== "cancelled" && order.code === code).length;
}
export function remaining(state: Trial, slot: Slot) {
  const active = state.orders.filter(order => order.slot === slot.id && order.status !== "cancelled");
  if (slot.kind === "table" && active.length) return 0;
  return slot.capacity - active.reduce((sum, item) => sum + item.count, 0);
}

export function quote(state: Trial, input: Input, now: number, business?: Business) {
  const slot = state.slots.find(s => s.id === input.slot);
  if (!slot || starts(slot) <= now) return "Bu vaxt keçib. Başqa vaxt seçin.";
  const { issue } = bookingHours(business, slot);
  if (issue) return issue;
  if (!validInt(input.count, 1, remaining(state, slot))) return "Bu qədər boş yer yoxdur.";
  const code = codeKey(input.code);
  const coupon = state.coupons.find(c => c.code === code);
  const subtotal = slot.price * (slot.kind === "table" ? 1 : input.count);
  if (code) {
    if (!subtotal) return "Ödənişsiz xidmət üçün kod lazım deyil.";
    if (!coupon) return "Endirim kodunu yoxlayın.";
    if (coupon.expires < bakuDate(now)) return "Kodun vaxtı bitib.";
    if (used(state, code) >= coupon.limit) return "Kodun istifadə limiti bitib.";
  }
  const discount = Math.round(subtotal * (coupon?.percent ?? 0) / 100);
  return { subtotal, discount, total: subtotal - discount, code };
}

export function reserve(state: Trial, input: Input, now: number, business?: Business) {
  if (input.requestId && state.orders.some(order => order.requestId === input.requestId)) return state;
  const price = quote(state, input, now, business);
  if (typeof price === "string") return price;
  const name = clean(input.name);
  if (!name) return "Adınızı yazın.";
  const order: Booking = { ...input, name, code: price.code, total: price.total, id: state.orders.length + 1,
    status: "pending", history: [{ at: now, status: "pending" }] };
  return { ...state, orders: [order, ...state.orders] };
}

export function transition(state: Trial, id: number, status: Status, now: number) {
  const current = state.orders.find(o => o.id === id);
  if (!current || (current.status !== "pending" && current.status !== "accepted")) return state;
  if (status !== "cancelled" && status !== (current.status === "pending" ? "accepted" : "done")) return state;
  return { ...state, orders: state.orders.map(order => order.id !== id ? order :
    { ...order, status, history: [...order.history, { at: now, status }] }) };
}

export function totals(orders: Booking[]) {
  const done = orders.filter(o => o.status === "done");
  return { revenue: done.reduce((sum, o) => sum + o.total, 0), sales: done.length,
    cancelled: orders.filter(o => o.status === "cancelled").length };
}
