export function validCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function ratio(value: number | undefined, total: number, percent = false) {
  if (!validCount(value) || !validCount(total) || total === 0) return "—";
  return ((value / total) * (percent ? 100 : 1)).toLocaleString("az-AZ", { maximumFractionDigits: 2 }) + (percent ? "%" : "");
}

export function previousPeriod<T extends { date: string }>(rows: T[], from: string, days: number) {
  const start = Date.parse(from + "T00:00:00Z");
  if (!Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== from
    || !Number.isSafeInteger(days) || days <= 0 || !Array.isArray(rows) || days > rows.length) return [];
  const byDate = new Map<string, T>();
  for (const row of rows) {
    if (!row || byDate.has(row.date)) return [];
    byDate.set(row.date, row);
  }
  const selected: T[] = [];
  for (let i = days; i > 0; i--) {
    const date = new Date(start - i * 86400000).toISOString().slice(0, 10);
    const row = byDate.get(date);
    if (!row) return [];
    selected.push(row);
  }
  return selected;
}

type ReportPeriod = { from: string; to: string; days: number };

// Require all current dates, including leap days, before comparing with a previous range.
export function hasCurrentPeriod(rows: { date: string }[], { from, to, days }: ReportPeriod) {
  const end = Date.parse(to + "T00:00:00Z");
  if (!Number.isFinite(end) || new Date(end).toISOString().slice(0, 10) !== to || rows.length !== days) return false;
  const next = new Date(end + 86400000).toISOString().slice(0, 10);
  return previousPeriod(rows, next, days)[0]?.date === from;
}

export function comparableTotal<K extends string>(
  rows: ({ date: string } & Record<K, number>)[], metric: K, trackedSince?: string | null,
) {
  if (!rows.length || !rows.every(row => validCount(row[metric]))) return;
  if (metric === "views") {
    const since = typeof trackedSince === "string" && costDate(trackedSince);
    if (!since || rows.some(row => row.date < since)) return;
  }
  const total = rows.reduce((sum, row) => sum + row[metric], 0);
  if (validCount(total)) return total;
}

export function periodChange(current: number, previous?: number) {
  if (!validCount(current) || !validCount(previous) || previous === 0) return "";
  return ((current - previous) / previous).toLocaleString("az-AZ", {
    style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero",
  });
}

export function costDate(raw: string) {
  const match = raw.match(/^(\d\d)[./-](\d\d)[./-](\d{4})(?=$|[ T])/);
  const day = match ? [match[3], match[2], match[1]].join("-") : raw.match(/^\d{4}-\d\d-\d\d(?=$|[ T])/)?.[0];
  if (!day) return "";
  const calendar = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== day) return "";
  if (/(?:Z|[+-]\d\d:?\d\d)$/i.test(raw)) {
    const date = new Date(raw);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Baku" }).format(date) : "";
  }
  return day;
}

export type Expense = { id: string; kind: "business" | "user"; transaction_id: string; cost: string; paid_at: string; status?: string; refund_id?: string; original_transaction_id?: string };
// User and business ledgers can reuse an id. Keep distinct partial refunds and
// conflicting versions until expenseReport can verify the refund identifiers.
export function expenseRowKey(item: Expense) {
  return JSON.stringify([item.kind, item.id, item.transaction_id, item.refund_id,
    item.original_transaction_id, item.refund_id ? item.cost : undefined]);
}

function centsOf(value: string) {
  if (typeof value !== "string" || !/^-?\d+(?:\.\d{1,2})?$/.test(value)) return;
  const [whole, decimal = ""] = value.split(".");
  const cents = Number(whole + decimal.padEnd(2, "0"));
  if (Number.isSafeInteger(cents)) return cents;
}

type CostTotals = { total: string; user: string; business: string; count: number };

export function reconciledTotals(totals: CostTotals, completeReport?: CostTotals) {
  if (!totals || !validCount(totals.count)) return false;
  const total = centsOf(totals.total), user = centsOf(totals.user), business = centsOf(totals.business);
  if (total == null || user == null || business == null || total !== user + business) return false;
  return !completeReport || (total === centsOf(completeReport.total) && user === centsOf(completeReport.user)
    && business === centsOf(completeReport.business));
}

export function expenseReport<T extends Expense>(items: T[], id: string, start: string, end: string) {
  const term = id.trim().toLowerCase();
  let business = 0, user = 0, refunded = 0;
  const refunds = new Map<string, string>();
  const results = items.filter(item => {
    if (term && ![item.transaction_id, item.original_transaction_id, item.refund_id].some(key => key?.toLowerCase().includes(term))) return false;
    const date = costDate(item.paid_at || "");
    if ((start || end) && (!date || date < start || (end && date > end))) return false;
    const cents = centsOf(item.cost);
    if (cents == null) throw new Error("Xərc məbləği dəqiqləşdirilməlidir.");
    const refund = cents < 0 || item.status === "refunded" || !!item.refund_id;
    if (item.refund_id) {
      const signature = JSON.stringify([item.kind, item.original_transaction_id, Math.abs(cents)]);
      const seen = refunds.get(item.refund_id);
      if (seen && seen !== signature) throw new Error("Geri ödənişin məlumatları uyğun gəlmir.");
      if (seen) return false;
      refunds.set(item.refund_id, signature);
    }
    const amount = refund ? -Math.abs(cents) : cents;
    if (item.kind === "business") business += amount;
    else user += amount;
    if (refund) refunded += Math.abs(amount);
    return true;
  });
  const azn = (cents: number) => {
    if (!Number.isSafeInteger(cents)) throw new Error("Xərc məbləği dəqiqləşdirilməlidir.");
    const digits = String(Math.abs(cents)).padStart(3, "0");
    return (cents < 0 ? "-" : "") + digits.slice(0, -2) + "." + digits.slice(-2);
  };
  return { results, totals: { count: results.length, user: azn(user), business: azn(business),
    total: azn(user + business), refunded: azn(refunded) } };
}

export function refundLabel(row: Expense, items: readonly Expense[]) {
  if (!row.refund_id && row.status !== "refunded" && Number(row.cost) >= 0) return "";
  const original = items.find(item => row.original_transaction_id && !item.refund_id && item.status !== "refunded" &&
    item.transaction_id === row.original_transaction_id && item.kind === row.kind && Number(item.cost) > 0);
  if (!original) return "Geri ödəniş";
  const cents = Math.abs(centsOf(row.cost) ?? NaN);
  const paid = centsOf(original.cost) ?? NaN;
  return cents === paid ? "Tam geri ödəniş" : cents < paid ? "Qismən geri ödəniş" : "Geri ödəniş";
}

export function periodBreakdown(costs: { period: string; period_count: number; period_by_keyword?: { keyword: string; count: number; cost: string }[] }) {
  const rows = costs.period_by_keyword;
  const period = centsOf(costs.period);
  if (!Array.isArray(rows) || period == null || !validCount(costs.period_count)) return;
  let sum = 0, count = 0;
  const seen = new Set<string>();
  for (const row of rows) {
    const key = typeof row?.keyword === "string" ? row.keyword.trim().toLowerCase() : "";
    const cents = centsOf(row?.cost);
    if (!key || seen.has(key) || cents == null || !validCount(row.count)) return;
    seen.add(key);
    sum += cents;
    count += row.count;
    if (!Number.isSafeInteger(sum)) return;
  }
  if (sum === period && count === costs.period_count) return rows;
}

export function medianDuration(seconds: number | undefined) {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return;
  const rounded = Math.round(seconds);
  return rounded < 60 ? rounded + " san" : Math.floor(rounded / 60) + " dəq" + (rounded % 60 ? " " + rounded % 60 + " san" : "");
}

export function validActiveDays(days: unknown, periodDays: number): days is number {
  return validCount(days) && days > 0 && days <= periodDays;
}

export function dailyComparison(views: number, days?: number, peerAverage?: number, periodDays = Infinity) {
  if (!validActiveDays(days, periodDays) || !validCount(views)) return "—";
  const average = ratio(views, days);
  if (peerAverage == null || !Number.isFinite(peerAverage) || peerAverage <= 0) return average;
  const delta = (views / days - peerAverage) / peerAverage;
  if (!Number.isFinite(delta)) return average;
  return average + " (" + (delta > 0 ? "+" : "") + delta.toLocaleString("az-AZ", { style: "percent", maximumFractionDigits: 1 }) + ")";
}

/** Only a period-specific active listing count can be used as the denominator. */
export function inquiriesPerActiveListing(inquiries?: number, active?: number) {
  if (inquiries === undefined || active === undefined || !Number.isSafeInteger(inquiries) ||
    inquiries < 0 || !Number.isSafeInteger(active) || active < 1) return;
  return ratio(inquiries, active);
}


export function levelInquiries(counts?: Record<string, number>) {
  return ["simple", "premium", "vip"].flatMap(level => {
    const count = counts?.[level];
    return validCount(count) ? [{ level, count }] : [];
  });
}
