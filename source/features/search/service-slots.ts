import { serviceTime } from "@/features/listings/service-time";

export type ServiceSlot = { start: number; end: number };

export function readServiceSlots(raw: unknown): ServiceSlot[] | undefined {
  if (!Array.isArray(raw)) return;
  return raw.flatMap(slot => {
    if (slot?.available !== true) return [];
    const start = serviceTime(slot.starts_at);
    const end = serviceTime(slot.ends_at);
    return start < end ? [{ start, end }] : [];
  });
}

const baku = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});

export function slotLabels(slots: ServiceSlot[] | undefined, now: number) {
  const entries = new Map<string, string>();
  for (const { start, end } of slots ?? []) {
    if (start < now) continue;
    const from = baku.format(start), to = baku.format(end);
    const shortDate = (stamp: string) => stamp.slice(0, 10).split("-").reverse().join(".");
    const label = shortDate(from) + " · " + from.slice(-5) + "–" + (from.slice(0, 10) === to.slice(0, 10) ? "" : shortDate(to) + " ") + to.slice(-5);
    entries.set(start + "-" + end, label);
  }
  return entries;
}
