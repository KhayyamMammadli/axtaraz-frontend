import { getPropertyFilterFields } from "@/features/search/property-filter-fields";
import { AD_TYPES, type AdType } from "./ad-types";

type DescriptionField = {
  id: string;
  label: string;
  choices?: Record<string, string>;
  integer?: boolean;
  unit?: string;
  format: (value: string) => string;
};

// Optional, visible prose only. Do not submit synthetic field IDs as category answers.
export function propertyDescriptionFields(category: string, fieldValues: Record<number, string>, variant?: AdType): DescriptionField[] {
  const fields = getPropertyFilterFields(category);
  const entries: DescriptionField[] = [];
  for (const field of fields) {
    if (field.native !== false) continue;
    if (field.requires) {
      const { id, value } = field.requires;
      const label = fields.find(parent => parent.id === id)?.options?.[value];
      if (fieldValues[id] !== value && (!label || fieldValues[id] !== label)) continue;
    }
    const id = String(field.id);
    const label = field.label.replace(/, (m²|sot)$/, "");
    const add = (choices: Record<string, string>, display = choices) =>
      entries.push({ id, label, choices, format: key => label + ": " + display[key] });
    switch (field.kind) {
      case "floor":
      case "buildingFloors":
        entries.push({ id, label, integer: true, format: value => label + ": " + value });
        break;
      case "landArea":
      case "area":
      case "rooms": {
        const unit = field.kind === "landArea" ? "sot" : field.kind === "area" ? "m²" : "otaq";
        entries.push({ id, label, unit, integer: field.kind === "rooms", format: value => label + ": " + value + " " + unit });
        break;
      }
      case "document":
        if (field.options) add(field.options, { ...field.options, deed: "Çıxarış var" });
        break;
      case "deed":
      case "furnished":
        if (field.options) add(field.options);
        break;
      case "officeBuilding":
        add({ business_center: "Biznes mərkəzi", apartment: "Yaşayış binasında", villa: "Villa tipli" });
        break;
      case "repair":
        add({ ...field.options, ...fields.find(item => item.kind === "finish")?.options });
        break;
      case "utilities": {
        if (variant === AD_TYPES.WANTED) break;
        const choices: Record<string, string> = { ...field.options, gas_water: "Qaz və su", gas_electricity: "Qaz və işıq",
          water_electricity: "Su və işıq", all: "Qaz, su və işıq" };
        entries.push({ id, label, choices, format: key => label + ": " + choices[key] + " var" });
        break;
      }
      case "transaction":
        if (field.options) add(field.options, variant === AD_TYPES.WANTED ? field.options : { sale: "Satılır", rent: "Kirayə verilir" });
        break;
    }
  }
  return entries;
}
