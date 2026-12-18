const day = 86_400_000;
export function restorePeriod(until: string | undefined, now = Date.now()) {
  const limit = until ? Date.parse(until) : NaN;
  if (!Number.isFinite(limit)) return null;
  return {
    date: new Date(limit).toLocaleDateString("az-AZ", { timeZone: "Asia/Baku" }),
    days: Math.max(0, Math.ceil((limit - now) / day)),
  };
}
export function estimatedRestoreDate(now = Date.now()) {
  return new Date(now + 14 * day).toLocaleDateString("az-AZ", { timeZone: "Asia/Baku" });
}
