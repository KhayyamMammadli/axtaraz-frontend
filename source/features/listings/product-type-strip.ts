import { detailsByTopic } from "@/features/search/discovery-topics";
import type { FilterField } from "@/features/filters/filter-panel";
import { availableChoices, fieldIsVisible, type FilterValues } from "@/features/filters/filter-selection";

// Pick a product family, never a specification like colour, condition or energy class.
// Options, order and labels come from the same resolved field as the filter drawer.
const productFields = new Set([
  "ael_type", "audioType", "asrv_type", "asrv_equipment", "alost_kind",
  "adx_appliance_type", "adx_construction_type", "adx_pet_supplies", "adx_grocery_type",
  "adx_equipment_use", "adx_spares_kind", "adx_apparel_type", "adx_beauty_type",
  "adx_outlet_group", "adx_enterprise_type", "adx_medical", "adx_jewel_type",
  "adx_venue_type", "adx_recreation", "adx_lost_object", "adx_stroller_type",
  "adx_walker_kind", "adx_carrier_kind", "adx_playpen_kind", "adx_playground_kind",
  "adx_child_textile", "adx_child_misc", "adx_bird_species", "adx_rodent_species",
  "adx_turtle_type", "adx_other_pet", "adx_aquarium", "adx_farm", "adx_phone_accessory",
  "adx_phone_part", "adx_office_device", "adx_stationery", "adx_wedding_item",
  "adx_commercial_type", "adx_toy_transport", "adx_laptop_kind", "adx_desktop_form", "adx_seat_type",
]);

// Form and older indexed versions of a choice share their native field number.
const typeIds = new Set([
  7, 10, 22, 25, 29, 34, 38, 51, 55, 99, 101, 103, 104, 105, 106, 108, 109, 110,
  111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 126, 127, 128, 129,
  130, 131, 132, 133, 135, 137, 145,
]);

function isProductField(field: FilterField) {
  if (productFields.has(field.key)) return true;
  const native = /^a(?:form_)?(\d+)$/.exec(field.key);
  return native && (typeIds.has(Number(native[1])) || ["Məhsul növü", "Məhsul kateqoriyası", "Xidmət növü"].includes(field.label));
}

export function productTypeStrip(fields: FilterField[], values: FilterValues) {
  const topic = values.adx_topic?.[0];
  const detail = topic && detailsByTopic[topic];
  const preferred = detail && fields.find(field => field.key === "adx_" + detail && fieldIsVisible(field, values));
  for (const field of preferred ? [preferred, ...fields] : fields) {
    if (field.type || (field !== preferred && !isProductField(field)) || !fieldIsVisible(field, values)) continue;
    const options = availableChoices(field, values)
      .filter(value => value !== (field.allOption ?? "Hamısı"))
      .map(value => ({ value, label: field.valueLabels?.[value] ?? value }));
    if (options.length) return { field, options, selected: values[field.key] ?? [] };
  }
}
