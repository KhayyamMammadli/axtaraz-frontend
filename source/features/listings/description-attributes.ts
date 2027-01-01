import { APARTMENT_RENT_OPTION, APARTMENT_TRANSACTION_FIELD, HOUSE_RENT_OPTION, HOUSE_TRANSACTION_FIELD } from "@/features/search/property-filter-fields";
import { discoveryFields } from "@/features/search/discovery-filters";
import { normalizeFilterNumber } from "@/features/search/filter-number";
import { filterRequirement } from "@/features/search/filter-relevance";
import { serviceEditorFields } from "@/features/search/service-filters";
import type { AdType } from "./ad-types";
import { propertyDescriptionFields } from "./property-description";
import { lostItemFields } from "@/features/search/lost-item-filters";
import { transportDescriptionFields } from "./transport-description";
import { electronicsDescriptionFields } from "./electronics-description";

export type DescriptionAttribute = ReturnType<typeof propertyDescriptionFields>[number] & {
  input?: { placeholder: string; normalize: (raw: string) => string | undefined };
};

export function descriptionAttributes(category: string, values: Record<number, string>, variant: AdType, nativeIds: number[]) {
  const fields: DescriptionAttribute[] = propertyDescriptionFields(category, values, variant).filter(field => !nativeIds.includes(Number(field.id)));
  const add = (field: DescriptionAttribute) => {
    if (!fields.some(existing => existing.label === field.label)) fields.push(field);
  };
  if (category === "116") {
    for (const { id, label, options } of lostItemFields) {
      if (id !== "lost_reward") add({ id, label, choices: options, format: key => label + ": " + options[key] });
    }
  }
  if (variant === "offer") transportDescriptionFields(category, values).forEach(add);
  electronicsDescriptionFields(category, values, nativeIds).forEach(add);
  for (const field of serviceEditorFields(category)) {
    if ((!field.offersOnly || variant === "offer") && Object.keys(field.choices).length) {
      add({ ...field, format: key => field.label + ": " + field.choices[key] });
    }
  }
  const keys = nativeIds.map(id => "a" + id);
  const transaction = category === "79" ? values[APARTMENT_TRANSACTION_FIELD]
    : category === "80" ? values[HOUSE_TRANSACTION_FIELD] : category === "82" ? values[81] : undefined;
  const rented = transaction && [APARTMENT_RENT_OPTION, HOUSE_RENT_OPTION, "4163", "Kirayə", "Kirayə verilir", "İcarəyə verilir"].includes(transaction);
  for (const field of discoveryFields(category)) {
    if (rented && ["property_terms", "property_financing"].includes(field.id)) continue;
    if (category === "79" && field.id === "topic" && transaction && !rented) continue;
    if ((field.id === "appliance_type" && nativeIds.includes(105)) || (field.id === "sim_format" && nativeIds.includes(44))) continue;
    const delivery = field.id === "delivery_fee" || field.id === "delivery_method";
    if (delivery && (variant !== "offer" || nativeIds.some(id => [9, 154, 155, 396].includes(id)))) continue;
    const requirement = filterRequirement(category, (field.measure ? "r" : "a") + "dx_" + field.id, keys);
    const parent = requirement && values[Number(requirement.key.slice(1))];
    if (requirement && parent && /^\d+$/.test(parent) && !requirement.values.includes(parent)) continue;
    const choiceParent = parent && /^\d+$/.test(parent) ? parent : undefined;
    const choices = field.choices && Object.fromEntries(Object.entries(field.choices)
      .filter(([key]) => !choiceParent || !requirement?.choices?.[key] || requirement.choices[key].includes(choiceParent))
      .filter(([key]) => !(field.id === "topic" && key === "free"))
      .map(([key, [label]]) => [key, label]));
    if (choices && !Object.keys(choices).length) continue;
    const { id, label, integer, unit } = field;
    add({ id, label, integer, unit, choices,
      format: key => label + ": " + (choices ? choices[key] : key + (unit ? " " + unit : "")) });
  }
  return fields;
}

/** The answer as it is stored: the key of a choice or a normalized number / size */
export function attributeValue(field: DescriptionAttribute, raw: string): { value: string; error?: undefined } | { value?: undefined; error: string } {
  const value = field.choices ? Object.hasOwn(field.choices, raw) && raw
    : field.input ? field.input.normalize(raw)
    : normalizeFilterNumber(raw, field.integer ? "integer" : "decimal");
  if (!value) return { error: "Dəyəri seçin və ya düzgün daxil edin." };
  if (["floor", "building_floors", "73", "seat_count"].includes(field.id)) {
    const max = field.id === "73" ? 20 : 999;
    if (Number(value) < 1 || Number(value) > max) return { error: `1–${max} arasında tam ədəd daxil edin.` };
  }
  if (["72", "78"].includes(field.id) && !Number(value)) return { error: "Sahə sıfırdan böyük olmalıdır." };
  if (["vessel_length", "vessel_power"].includes(field.id) && !Number(value)) return { error: "Sıfırdan böyük ədəd daxil edin." };
  return { value };
}
export function appendAttribute(description: string, field: DescriptionAttribute, raw: string) {
  const { value, error } = attributeValue(field, raw);
  if (value === undefined) return { error };
  if (field.id === "floor" || field.id === "building_floors") {
    const current = Number(description.match(/^Mərtəbə: (\d+)$/m)?.[1]);
    const total = Number(description.match(/^Binanın mərtəbə sayı: (\d+)$/m)?.[1]);
    if (field.id === "floor" ? Number(value) > total : current > Number(value)) {
      return { error: "Mərtəbə binanın mərtəbə sayından çox ola bilməz." };
    }
  }
  const line = field.format(value);
  if (description.split("\n").some(part => part.trim().startsWith(field.label + ":"))) {
    return { error: "Bu xüsusiyyət artıq var. Dəyəri təsvirdə dəyişə bilərsiniz." };
  }
  const next = description + (description && !description.endsWith("\n") ? "\n" : "") + line;
  return { next, line };
}
