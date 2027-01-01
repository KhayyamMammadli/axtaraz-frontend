import { discoveryFields } from "@/features/search/discovery-filters";
import { filterRequirement } from "@/features/search/filter-relevance";
import { AD_TYPES, type AdType } from "./ad-types";
import { attributeValue, descriptionAttributes, type DescriptionAttribute } from "./description-attributes";
import type { ListingFieldOption } from "./edit-api";
import { attributeId } from "./form-attributes";

/** Categories where a lost item ad also has attributes */
const LOST_CATEGORIES = ["48", "116"];

/**
 * The attributes of the category form that fit the other answers: a monitor has no RAM type, a sold flat no rental terms.
 * Inputs without an "attr_" key are returned as they are. `values` holds option indices, not labels.
 */
export function attributeOptions(category: string, options: ListingFieldOption[], values: Record<number, string>, variant: AdType) {
  const fields = new Map<number, DescriptionAttribute>();
  if (!options.some(option => attributeId(option.code))) return { options, fields };
  const nativeIds = options.filter(option => !attributeId(option.code)).map(option => option.id);
  const current = new Map(descriptionAttributes(category, values, variant, nativeIds).map(field => [field.id, field]));
  const initial = new Map(descriptionAttributes(category, {}, variant, nativeIds).map(field => [field.id, field]));
  const discovery = new Map(discoveryFields(category).map(field => [field.id, field]));
  const filterKey = (id: string) => {
    const field = discovery.get(id);
    return field ? (field.measure ? "rdx_" : "adx_") + id : "a" + id;
  };
  const answers = new Map(options.map(option => {
    const id = attributeId(option.code);
    return [id ? filterKey(id) : "a" + option.id, values[option.id]?.trim() ?? ""];
  }));
  const lostWithout = variant === AD_TYPES.LOST && !LOST_CATEGORIES.includes(category);

  const visible = options.flatMap(option => {
    const id = attributeId(option.code);
    // The delivery control resolves these fields together, including legacy pickup answers.
    if (!id || (!lostWithout && (id === "delivery_fee" || id === "delivery_method"))) return [option];
    const field = current.get(id);
    if (!field || lostWithout) return [];
    const requirement = filterRequirement(category, filterKey(id), [...answers.keys()]);
    const parent = requirement && answers.get(requirement.key);
    if (requirement && (parent ? !requirement.values.includes(parent) : !requirement.allowEmpty)) return [];
    fields.set(option.id, field);
    if (!option.options.length) return [option];
    // An option added in the panel is unknown here and always stays
    const known = { ...discovery.get(id)?.choices, ...initial.get(id)?.choices };
    const choices = option.options.filter(({ index }) => {
      const parents = requirement?.choices?.[index];
      return (!Object.hasOwn(known, index) || Object.hasOwn(field.choices ?? {}, index))
        && (!parent || !parents || parents.includes(parent));
    });
    return choices.length === option.options.length ? [option] : choices.length ? [{ ...option, options: choices }] : [];
  });
  return { options: visible, fields };
}

/** The first wrong number among the filled attributes */
export function attributeProblem(options: ListingFieldOption[], fields: ReadonlyMap<number, DescriptionAttribute>, values: Record<number, string>) {
  const numbers = new Map<string, number>();
  for (const option of options) {
    const field = fields.get(option.id);
    const raw = values[option.id]?.trim();
    if (!field || !raw || option.options.length) continue;
    const { value, error } = attributeValue(field, raw);
    if (error) return `${option.title}: ${error}`;
    numbers.set(field.id, Number(value));
  }
  if (Number(numbers.get("floor")) > Number(numbers.get("building_floors"))) return "Mərtəbə binanın mərtəbə sayından çox ola bilməz.";
}
