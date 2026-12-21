import { getTransportFilterFields } from "@/features/search/transport-filter-fields";
import type { DescriptionAttribute } from "./description-attributes";

// Match the supported radial diameter interval (10–30", in half-inch steps).
const diameters = Object.fromEntries(Array.from({ length: 41 }, (_, index) => {
  const size = String(10 + index / 2);
  return [size, "R" + size];
}));

// These optional lines stay visible to the seller and are parsed by transportMatches.
// Keep title-only filters and measurements requiring a compound size out of this list.
export function transportDescriptionFields(category: string, values: Record<number, string>): DescriptionAttribute[] {
  const fields = getTransportFilterFields(category);
  const result: DescriptionAttribute[] = [];
  for (const field of fields) {
    if (typeof field.id !== "string") continue;
    if (field.requires) {
      const { id, value } = field.requires;
      const parent = fields.find(candidate => candidate.id === id);
      if (!values[id] || (values[id] !== value && values[id] !== parent?.options?.[value])) continue;
    }
    const id = field.id;
    const label = field.label.split(",")[0];
    const add = (choices: Record<string, string>, format = (key: string) => choices[key]) =>
      result.push({ id, label, choices, format: key => label + ": " + format(key) });
    if (field.range) {
      const { integer } = field.range;
      const unit = field.kind === "workHours" ? "motosaat" : field.range.unit;
      result.push({ id, label, integer, unit, format: value => label + ": " + value + (unit ? " " + unit : "") });
      continue;
    }
    if (field.kind === "wheelDiameter") add(diameters);
    const options = field.options;
    if (!options) continue;
    switch (field.kind) {
      case "driveSystem":
        if (values[19] === "54987" || values[19] === "Tam") add(options);
        break;
      case "accident":
      case "paint":
      case "credit":
      case "barter":
        add(options);
        break;
      case "equipment":
        add(options, key => key === "abs" ? "ABS sistemi" : options[key]);
        break;
      case "tireSeason":
        add(options, key => options[key] + " şinləri");
        break;
    }
  }
  return result;
}
