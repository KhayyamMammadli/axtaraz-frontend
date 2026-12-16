// Reject impossible calendar dates and implicit browser time zones before comparing intervals.
export function serviceTime(raw: unknown): number {
  if (typeof raw !== "string") return NaN;
  const match = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(raw);
  if (!match) return NaN;
  const date = new Date(match[1] + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || !date.toISOString().startsWith(match[1])) return NaN;
  return Date.parse(raw);
}
