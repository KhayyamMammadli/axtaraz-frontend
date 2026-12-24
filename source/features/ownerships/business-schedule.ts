import type { Ownership } from "./api";
import { businessDays } from "./business-contact";

export const week = ["Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar"];

// Monday = 1, Sunday = 7. An empty array is an explicit closure, including on an exception date.
export type Schedule = {
  timezone?: string;
  days?: Record<string, string[]>;
  exceptions?: Record<string, string[]>;
};

export type Business = Pick<Ownership, "work_days" | "work_day_names" | "work_schedule">;
export function scheduledDays(business: Business) {
  const ids = businessDays(business.work_days ?? []);
  if (ids.length) return ids;
  return businessDays((business.work_day_names ?? []).map(name => week.indexOf(name) + 1));
}

export function interval(value: string) {
  const match = typeof value === "string" && /^(\d\d):(\d\d)\s*[–-]\s*(\d\d):(\d\d)$/.exec(value);
  if (!match) return;
  const [h, m, eh, em] = match.slice(1).map(Number);
  if (h > 23 || m > 59 || eh > 24 || em > 59 || (eh === 24 && em)) return;
  const start = h * 60 + m, end = eh * 60 + em;
  if (start === end) return;
  return { start, end: end < start ? end + 1440 : end, text: value.replace(/\s*[-–]\s*/, "–") };
}

// Compare against both the same week and its next boundary for Sunday night shifts.
export function overlappingDays(days: number[], schedule: Schedule) {
  const ranges = days.flatMap(day => (schedule.days?.[day] ?? []).flatMap(row => {
    const range = interval(row);
    const offset = (day - 1) * 1440;
    return range ? [{ day, start: offset + range.start, end: offset + range.end }] : [];
  })).sort((left, right) => left.start - right.start);
  const conflicts = new Set<number>();
  const weekMinutes = 7 * 1440;
  let latest = ranges.at(-1);
  if (!latest) return conflicts;
  for (const range of ranges) {
    if (range.end > latest.end) latest = range;
  }
  let previousDay = latest.day;
  let previousEnd = latest.end - weekMinutes;
  for (const range of ranges) {
    if (range.start < previousEnd) {
      conflicts.add(previousDay);
      conflicts.add(range.day);
    }
    if (range.end > previousEnd) {
      previousEnd = range.end;
      previousDay = range.day;
    }
  }
  return conflicts;
}

function clock(now: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit",
      day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(now);
    const get = (name: string) => Number(parts.find(part => part.type === name)?.value);
    return { date: Date.UTC(get("year"), get("month") - 1, get("day")), minute: get("hour") * 60 + get("minute") };
  } catch { return null; }
}

function calendarDays(business: Business, date: number) {
  const schedule = business.work_schedule;
  const days = scheduledDays(business);
  return (offset: number) => {
    const day = new Date(date + offset * 86400000);
    const weekday = day.getUTCDay() || 7;
    const exception = schedule?.exceptions?.[day.toISOString().slice(0, 10)];
    const fallback = days.includes(weekday) ? undefined : days.length ? [] : undefined;
    const raw = exception ?? schedule?.days?.[weekday] ?? fallback;
    const intervals = (Array.isArray(raw) ? raw : []).flatMap(value => interval(value) ?? []).sort((a, b) => a.start - b.start);
    const closed = Array.isArray(raw) && raw.length === 0;
    const label = closed ? "İstirahət" : intervals.map(row => row.text).join(", ") || "Saatlar göstərilməyib";
    return { weekday, intervals, closed, label, exception: exception !== undefined };
  };
}

type Visit = { date: string; time: string; minutes: number };

// A booking must fit continuously, including past midnight. Explicit dates override overnight shifts.
export function bookingHours(business: Business | undefined, visit: Visit) {
  const date = Date.parse(visit.date + "T00:00:00Z");
  if (!business || !Number.isFinite(date)) return { label: "", issue: "" };
  const at = calendarDays(business, date);
  const today = at(0);
  const [hours, minutes] = visit.time.split(":").map(Number);
  const start = hours * 60 + minutes;
  let through = start;
  const ranges = [-1, 0, 1].flatMap(offset => {
    const day = at(offset);
    // Missing hours are unrestricted in the trial. An explicit empty array means closed.
    const ranges = day.closed || day.intervals.length ? day.intervals : [{ start: 0, end: 1440 }];
    const limit = at(offset + 1).exception ? 1440 : Infinity;
    return ranges.map(range => ({ start: range.start + offset * 1440, end: Math.min(range.end, limit) + offset * 1440 }));
  }).sort((a, b) => a.start - b.start);
  for (const range of ranges) {
    if (range.start > through) break;
    through = Math.max(through, range.end);
  }
  const carry = ranges.find(range => range.start < 0 && range.end > 0);
  const until = carry && String(Math.floor(carry.end / 60)).padStart(2, "0") + ":" + String(carry.end % 60).padStart(2, "0");
  const label = carry ? "00:00–" + until + (today.closed ? "" : ", " + today.label) : today.label;
  const issue = through >= start + visit.minutes ? "" : today.closed && !carry
    ? "Bu gün iş günü deyil. Başqa tarix seçin."
    : "Görüş iş saatlarına tam sığmalıdır. Saatı və ya müddəti dəyişin.";
  return { label, issue };
}

export function businessSchedule(business: Business, now: Date) {
  const schedule = business.work_schedule;
  const time = clock(now, schedule?.timezone ?? "Asia/Baku");
  if (!time || (!scheduledDays(business).length && !schedule?.days && !schedule?.exceptions)) return null;
  const { date, minute } = time;
  const at = calendarDays(business, date);
  const today = at(0);
  const overnight = !today.exception && at(-1).intervals.find(row => row.end > minute + 1440);
  const current = overnight || today.intervals.find(row => row.start <= minute && minute < row.end);
  const known = Boolean(current || today.intervals.length || today.closed);
  let next = "";
  if (!current && known) {
    for (let offset = 0; offset <= 7; offset++) {
      const day = offset ? at(offset) : today;
      if (!day.closed && !day.intervals.length) break;
      const upcoming = day.intervals.find(row => offset || row.start > minute);
      if (upcoming) {
        next = [offset === 0 ? "Bu gün" : offset === 1 ? "Sabah" : week[day.weekday - 1], upcoming.text.slice(0, 5)].join(" · ");
        break;
      }
    }
  }
  const label = current ? "Açıqdır · " + current.text : !known ? "Saatlar göstərilməyib" : "Bağlıdır" + (next ? " · " + next : "");
  const rows = week.map((name, i) => ({ name, label: at(i + 1 - today.weekday).label }));
  return { label, open: known ? Boolean(current) : null, weekday: today.weekday, rows };
}
