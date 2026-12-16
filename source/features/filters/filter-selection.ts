import type { SearchFacet } from "@/features/search/api";
import type { FilterField, FilterRanges } from "./search-filters";

export type FilterValues = Record<string, string[]>;

export function withFilterValues(values: FilterValues, key: string, selected: string[]) {
  const next = { ...values };
  if (selected.length) next[key] = selected;
  else delete next[key];
  return next;
}

export function toggleFilterValue(values: FilterValues, field: FilterField, option: string) {
  const selected = values[field.key] ?? [];
  if (option === (field.allOption ?? "Hamısı")) return withFilterValues(values, field.key, []);
  if (selected.includes(option)) return withFilterValues(values, field.key, selected.filter(value => value !== option));
  const retained = selected.filter(value => !field.conflicts?.[option]?.includes(value));
  return withFilterValues(values, field.key, field.multiple ? [...retained, option] : [option]);
}

function isCompatibleChoice(field: FilterField, option: string, values: FilterValues) {
  if (option === (field.allOption ?? "Hamısı")) return true;
  const tuples = field.combinations?.[option];
  if (tuples?.length) {
    // One observed device must match every constraint, not just each independent pair.
    return tuples.some(tuple => Object.entries(tuple).every(([key, allowed]) =>
      !values[key]?.length || allowed.some(value => values[key].includes(value))));
  }
  return (field.dependencies ?? []).every(({ key, choices, matchRequired }) => {
    const parents = values[key];
    if (!parents?.length) return true;
    if (!Object.hasOwn(choices, option)) return !matchRequired;
    return choices[option].some(value => parents.includes(value));
  });
}

export function availableChoices(field: FilterField, values: FilterValues) {
  if (!field.dependencies?.length) return field.options;
  const selected = values[field.key] ?? [];
  const options = field.options.filter(option => selected.includes(option) || isCompatibleChoice(field, option, values));
  const allOnly = options.length === 1 && options[0] === (field.allOption ?? "Hamısı");
  return allOnly && field.dependencies.some(dependency => dependency.matchRequired) ? [] : options;
}

export function fieldIsVisible(field: FilterField, values: FilterValues) {
  const requirement = field.visibleWhen;
  if (!requirement) return true;
  const selected = values[requirement.key] ?? [];
  if (!selected.length) return Boolean(requirement.allowEmpty
    || (requirement.preserveOrphan && (field.type === "range" || values[field.key]?.length)));
  if (requirement.values) return requirement.values.some(value => selected.includes(value));
  if (requirement.excludedValue && selected.includes(requirement.excludedValue)) return false;
  return requirement.value === undefined || selected.includes(requirement.value);
}

/** In both the drawer and quick filters, remove only children invalidated by the changed parent. */
export function pruneDependentFilters(fields: FilterField[], values: FilterValues, ranges: FilterRanges, changedKey: string) {
  let nextRanges = ranges;
  let next = values;
  const changes = [changedKey];
  for (let index = 0; index < changes.length; index++) {
    const parent = changes[index];
    for (const field of fields) {
      const selected = next[field.key];
      const paired = field.combinations && Object.values(field.combinations).some(rows => rows.some(row => Object.hasOwn(row, parent)));
      if (!paired && field.visibleWhen?.key !== parent && !field.dependencies?.some(dependency => dependency.key === parent)) continue;
      const emptyParent = field.visibleWhen?.preserveOrphan && !field.visibleWhen.allowEmpty && !next[parent]?.length;
      const visible = !emptyParent && fieldIsVisible(field, next);
      if (!visible && nextRanges[field.key]) {
        if (nextRanges === ranges) nextRanges = { ...ranges };
        delete nextRanges[field.key];
      }
      if (!selected?.length) continue;
      const compatible = visible ? selected.filter(value => isCompatibleChoice(field, value, next)) : [];
      if (compatible.length === selected.length) continue;
      next = withFilterValues(next, field.key, compatible);
      changes.push(field.key);
    }
  }
  return [next, nextRanges] as const;
}

// Use known controls only: a missing model or native facet cannot consume a slot.
// Keep conditional children next to the parent without displacing core criteria.
export function orderedDrawerFields(fields: FilterField[], preferred: readonly (string | undefined)[], coreLimit = 5) {
  const byKey = new Map(fields.filter(field => field.key !== "sort" && field.key !== "category").map(field => [field.key, field]));
  const primary: FilterField[] = [];
  const primaryKeys = new Set<string>();
  let coreCount = 0;
  for (const key of new Set(preferred)) {
    const field = key && byKey.get(key);
    if (!field) continue;
    const contextual = field.visibleWhen && !fieldIsVisible(field, {}) && primaryKeys.has(field.visibleWhen.key);
    if (!contextual && coreCount === coreLimit) continue;
    if (!contextual) coreCount++;
    primary.push(field);
    primaryKeys.add(field.key);
  }
  const secondary = [...byKey.values()].filter(field => !primaryKeys.has(field.key));
  return { fields: [...primary, ...secondary], secondary: new Set(secondary.map(field => field.key)) };
}

// The parent electronics index can contain independent swatches and device-specific
// color names. Combining their IDs would require every listing to match both schemas.
const colorTitles = new Map([[1, "Ümumi rəng"], [42, "Telefonun rəngi"], [68, "Planşetin rəngi"]]);

export function distinguishColorFacets(facets: SearchFacet[]) {
  const colors = facets.filter(field => colorTitles.has(field.id) && field.title.trim().toLocaleLowerCase("az") === "rəng");
  if (colors.length < 2) return facets;
  return facets.map(field => colors.includes(field) ? { ...field, title: colorTitles.get(field.id) ?? field.title } : field);
}
