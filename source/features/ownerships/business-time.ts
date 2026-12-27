const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Baku" });
export function bakuDate(now = Date.now()) {
  return calendar.format(now);
}

// datetime-local fields contain a Baku wall time, regardless of device time zone.
// Date.parse alone can silently move a nonexistent calendar date into the next month.
export function bakuTimestamp(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  const time = Date.parse(value + ":00+04:00");
  return Number.isFinite(time) && bakuDate(time) === value.slice(0, 10) ? time : NaN;
}
