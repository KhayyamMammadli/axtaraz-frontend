import { toMillis } from "./penalty";

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Time of a notification / support message. The api may send a date ("2026-12-04 10:15:00", ISO, unix) or a text
 * it already formatted; a value that is not a date is shown as it is.
 */
export function formatWhen(value: unknown, withTime = true): string {
  if (value === null || value === undefined || value === "") return "";
  const millis = toMillis(value);
  if (millis === null) return typeof value === "string" ? value : "";
  const date = new Date(millis);
  const now = new Date();
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (sameDay(date, now)) return time;
  const day = `${pad(date.getDate())}.${pad(date.getMonth() + 1)}${date.getFullYear() === now.getFullYear() ? "" : `.${date.getFullYear()}`}`;
  return withTime ? `${day} ${time}` : day;
}

/** Unread badge text */
export function badgeCount(count: number) {
  return count > 99 ? "99+" : String(count);
}

/** #rgb / #rrggbb / #rrggbbaa of a system sender, or the fallback */
export function safeColor(value: unknown, fallback = "#fa3a4d") {
  return typeof value === "string" && /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim()) ? value.trim() : fallback;
}
