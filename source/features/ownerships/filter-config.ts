import type { FilterConfig, FilterField } from "@/features/filters/search-filters";
import type { FilterValues } from "@/features/filters/filter-selection";
import { businessEntry, rankEntries } from "@/features/search/universal-search";
import { scheduledDays, interval } from "./business-schedule";
import type { Ownership } from "./api";
import { businessCards, type LocalPreview } from "./business-cards";
import { activityLabels, publishedAreas } from "./business-areas";
import { isFeaturedBusiness } from "./featured-business";

export type BusinessQuery = Record<string, string | string[] | undefined>;
export type BusinessFacets = { category: string; activities: string[]; delivery: boolean; daily: boolean; credit: boolean; discount: boolean };
const flags = { delivery: "Çatdırılma var", daily: "Hər gün işləyir", credit: "Kredit var", discount: "Endirim var" };
const flagKeys = Object.keys(flags) as (keyof typeof flags)[];

const sortLabels = { newest: "Ən yenilər", oldest: "Ən köhnələr" };

function facetsOf(business: Ownership): BusinessFacets {
  const days = scheduledDays(business);
  const daily = [1, 2, 3, 4, 5, 6, 7].every(day => {
    const rows = business.work_schedule?.days?.[day];
    return rows === undefined ? days.includes(day) : Array.isArray(rows) && rows.some(value => interval(value));
  });
  return {
    category: business.category?.title?.trim() ?? "", activities: activityLabels(publishedAreas(business)), daily,
    delivery: business.delivery_available === true,
    credit: business.credit_available === true, discount: business.has_active_discount === true,
  };
}

function directoryConfig(rows: BusinessFacets[], query: BusinessQuery): FilterConfig {
  const available = flagKeys.filter(key => {
    const raw = query[key];
    return rows.some(row => row[key]) || (Array.isArray(raw) ? raw.includes(flags[key]) : raw === flags[key]);
  });
  const categories = [...new Set(rows.flatMap(row => [row.category, ...row.activities]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "az"));
  const fields: FilterField[] = [
    { key: "category", label: "Biznes kateqoriyaları", icon: "category", multiple: true, expandable: true,
      searchable: categories.length > 7, options: ["Hamısı", ...categories] },
    { key: "sort", label: "Tarixə görə", icon: "sort", options: Object.keys(sortLabels), valueLabels: sortLabels },
    ...available.map((key): FilterField => ({
      key, label: flags[key], icon: key === "delivery" ? "delivery" : undefined, options: ["Hamısı", flags[key]],
    })),
  ];
  return { fields, booleanGroup: available.length ? available : undefined };
}

export function matchesBusinessFilters(row: BusinessFacets, values: FilterValues) {
  return (!values.category?.length || values.category.includes(row.category) || row.activities.some(title => values.category?.includes(title)))
    && flagKeys.every(key => !values[key]?.length || row[key]);
}

export function businessDirectoryHref(title: string, values: FilterValues, page = 1) {
  const params = new URLSearchParams();
  if (title) params.set("title", title);
  for (const key of ["category", "sort", ...flagKeys]) {
    for (const value of values[key] ?? []) params.append(key, value);
  }
  if (page > 1) params.set("page", String(page));
  return params.size ? `/ownerships?${params}` : "/ownerships";
}

export function businessDirectory(businesses: Ownership[], query: BusinessQuery, previews: LocalPreview[] = []) {
  const distinct = new Map<number, Ownership>();
  for (const item of businesses) {
    if (item.status !== "active") continue;
    const existing = distinct.get(item.id);
    if (!existing || (!isFeaturedBusiness(existing) && isFeaturedBusiness(item))) distinct.set(item.id, item);
  }
  // Only explicitly supplied local cards may bypass the active-only API list.
  const active = businessCards([...distinct.values()], previews).map(card => ({
    ...card, facets: facetsOf(card.business),
  }));
  const config = directoryConfig(active.map(row => row.facets), query);
  const selected: FilterValues = {};
  for (const field of config.fields) {
    const raw = query[field.key];
    const requested = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const valid = [...new Set(requested.filter(option => option !== "Hamısı" && field.options.includes(option)))];
    if (valid.length) selected[field.key] = field.multiple ? valid : valid.slice(0, 1);
  }
  const title = (Array.isArray(query.title) ? query.title[0] : query.title)?.trim() ?? "";
  const ranked = title ? rankEntries(active, title, row => businessEntry(row.business), "businesses") : [];
  const searched = title ? ranked.map(hit => hit.item) : active;
  const scores = new Map(ranked.map(hit => [hit.item, hit.score]));
  const matched = searched.filter(row => matchesBusinessFilters(row.facets, selected));
  const sort = selected.sort?.[0];
  matched.sort((aRow, bRow) => {
    const a = aRow.business;
    const b = bRow.business;
    if (!sort) {
      const featured = Number(!!bRow.preview || isFeaturedBusiness(b)) - Number(!!aRow.preview || isFeaturedBusiness(a));
      return (scores.get(bRow) ?? 0) - (scores.get(aRow) ?? 0) || featured;
    }
    const left = Date.parse(a.created_at ?? "");
    const right = Date.parse(b.created_at ?? "");
    if (Number.isFinite(left) !== Number.isFinite(right)) return Number.isFinite(left) ? -1 : 1;
    const order = left - right || a.id - b.id;
    return sort === "oldest" ? order : -order;
  });
  const cards = matched.map(({ business, preview }) => ({ business, preview }));
  const results = cards.map(card => card.business);
  const pageSize = 24;
  const lastPage = Math.max(1, Math.ceil(results.length / pageSize));
  const requested = Number(query.page);
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, lastPage) : 1;
  const pageItems = results.slice((page - 1) * pageSize, page * pageSize);
  return { config, selected, title, cards, results, pageItems, page, lastPage, facets: searched.map(row => row.facets) };
}
