import { serviceTime } from "./service-time";
import type { OfferType } from "./data";

export type ServiceWindow = { level: OfferType; endsAt?: number; startsAt?: number };

function level(value: unknown): value is OfferType {
  return value === "premium" || value === "vip" || value === "urgent";
}

// An explicit empty service array supersedes the legacy single level.
export function serviceWindows(raw: unknown): ServiceWindow[] | undefined {
  if (!Array.isArray(raw)) return;
  return raw.flatMap(row => {
    if (!level(row?.level) || (row.active !== undefined && row.active !== true)) return [];
    const startsAt = row.starts_at == null ? undefined : serviceTime(row.starts_at);
    const endsAt = row.ends_at == null ? undefined : serviceTime(row.ends_at);
    if ((startsAt !== undefined && !Number.isFinite(startsAt)) ||
        (endsAt !== undefined && !Number.isFinite(endsAt)) ||
        (startsAt !== undefined && endsAt !== undefined && endsAt <= startsAt)) return [];
    return [{ level: row.level, startsAt, endsAt }];
  });
}

export function currentServices(services: ServiceWindow[] | undefined, legacy: unknown, now: number) {
  const list: ServiceWindow[] = services ?? (level(legacy) ? [{ level: legacy }] : []);
  const active = new Set<OfferType>();
  let next = Infinity;
  for (const service of list) {
    if (service.endsAt !== undefined && now >= service.endsAt) continue;
    if (service.startsAt !== undefined && service.startsAt > now) {
      next = Math.min(next, service.startsAt);
      continue;
    }
    active.add(service.level);
    next = Math.min(next, service.endsAt ?? Infinity);
  }
  return { levels: Array.from(active), next };
}

export type BrandingTerm = { status?: string | null; ends_at?: string | null };

// Keep legacy cards when the API does not report a package term.
export function brandingDeadline(term?: BrandingTerm | null) {
  if (term?.status && ["expired", "inactive", "cancelled", "canceled", "ended"].includes(term.status.toLowerCase())) return 0;
  const end = serviceTime(term?.ends_at);
  return Number.isFinite(end) ? end : undefined;
}

export function showBrand(deadline: number | undefined, now: number | undefined) {
  return deadline === undefined || (now !== undefined && now < deadline);
}
