import type { CourseInfo } from "./business-activity";

export type CourseGroup = { id: number; key: string; title: string; schedule: string; start: number };

// The first date is the start, even if the end date is still in the future.
// A date without a start time stops being advertised at midnight in Baku.
export function groupStart(schedule: string) {
  const date = /^(\d{1,2})\.(\d{1,2})\.(\d{4})\b/.exec(schedule.trim());
  if (!date) return;
  const [, day, month, year] = date.map(Number);
  const time = /\b(\d{1,2}):(\d{2})\b/.exec(schedule);
  if (!time && /\d\s*:|\bsaat\b/i.test(schedule)) return;
  const hours = Number(time?.[1] ?? 0);
  const minutes = Number(time?.[2] ?? 0);
  const value = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  if (hours > 23 || minutes > 59 || value.getUTCFullYear() !== year ||
      value.getUTCMonth() !== month - 1 || value.getUTCDate() !== day) return;
  return value.getTime() - 4 * 60 * 60 * 1000;
}

export function courseGroups(contacts: { id: number; title: string }[], courses: Record<number, CourseInfo>) {
  return contacts.flatMap(({ id, title }) => {
    const schedule = courses[id]?.schedule;
    if (!schedule) return [];
    const start = groupStart(schedule);
    if (start === undefined) return [];
    // The next intake of the same program is a separate visibility decision.
    return [{ id, title, start, schedule, key: `group:${id}:${start}` }];
  }).sort((a, b) => a.start - b.start);
}

export function upcomingGroups(groups: CourseGroup[], now: number, hidden: string[] = []) {
  return groups.filter(group => group.start > now && !hidden.includes(group.key));
}
