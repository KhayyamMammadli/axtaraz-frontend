import { blockKeys, initialForm, type FormState } from "./business-form";
import { businessMenuLabels } from "./create-fields";
import { defaultMenu, readMenu, type MenuSettings } from "./profile-menu";
import type { Work } from "./sector-portfolio";

export type TrialFields = Omit<FormState, "template" | "pictures"> & {
  menuLinks: string[];
  selectedDays: number[];
  setup: MenuSettings;
  home?: MenuSettings;
};

export function blankTrialFields(): TrialFields {
  const { data, blocks, coordinates, schedule } = initialForm();
  return { data, blocks, coordinates, schedule, selectedDays: [], menuLinks: Object.keys(businessMenuLabels), setup: defaultMenu };
}

const blank = blankTrialFields();

// Keep only the additional editor fields here. Older drafts store these three separately.
export function extraFields(fields: TrialFields) {
  const data = { ...fields.data, name: "", slogan: "", about: "" };
  const extra = { ...fields, data };
  return JSON.stringify(extra) === JSON.stringify(blank) ? undefined : extra;
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}

function menu(value: MenuSettings) {
  const restored = readMenu(JSON.stringify(value));
  // A portfolio entry being typed may not yet be a valid published entry.
  if (Array.isArray(value.works)) {
    restored.works = value.works.filter((row: Work) => row &&
      [row.title, row.client, row.description, row.result, row.duration].every(text => typeof text === "string"));
  }
  return restored;
}

export function restoreFields(value: unknown): TrialFields | undefined {
  if (!value || typeof value !== "object") return;
  const raw = value as Partial<TrialFields>;
  const result = blankTrialFields();
  for (const [key, field] of Object.entries(result.data)) {
    const candidate = raw.data?.[key as keyof TrialFields["data"]];
    if (typeof candidate === typeof field) Object.assign(result.data, { [key]: candidate });
  }
  for (const key of blockKeys) {
    const rows = raw.blocks?.[key];
    if (Array.isArray(rows)) result.blocks[key] = rows.filter(row => row && strings([row.title, row.detail, row.note]));
  }
  const point = raw.coordinates;
  if (point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
    && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180) result.coordinates = point;
  for (const key of ["days", "exceptions"] as const) {
    const values = raw.schedule?.[key];
    if (values && typeof values === "object" && Object.values(values).every(strings)) result.schedule[key] = values;
  }
  if (strings(raw.menuLinks)) result.menuLinks = raw.menuLinks.filter(key => Object.hasOwn(businessMenuLabels, key));
  if (Array.isArray(raw.selectedDays)) result.selectedDays = raw.selectedDays.filter(Number.isSafeInteger);
  if (raw.setup) result.setup = menu(raw.setup);
  if (raw.home) result.home = menu(raw.home);
  return extraFields(result);
}
