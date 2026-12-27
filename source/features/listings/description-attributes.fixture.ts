import { attributeValue, type DescriptionAttribute } from "./description-attributes";

/** Test helper: writes an answer under a description the way the search filters read it ("Label: value unit") */
export function appendAttribute(description: string, field: DescriptionAttribute, raw: string): { next?: string; error?: string } {
  const { value, error } = attributeValue(field, raw);
  return value === undefined ? { error } : { next: description + (description && !description.endsWith("\n") ? "\n" : "") + field.format(value) };
}
