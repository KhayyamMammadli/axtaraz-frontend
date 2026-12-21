import {
  BAKU, propertyDistrictLabels, propertyDistrictRegions, propertyLandmarkLabels, propertyLocationFields,
  propertySettlementDistricts, propertySettlementLabels, propertySettlementRegions,
} from "@/features/search/property-geography";
import { propertyNeighborhoods } from "@/features/search/property-geography-data";
import { isDomesticPropertyCategory } from "@/features/search/property-filter-fields";
import type { ListingFieldOption } from "./edit-api";
import type { EditorDraft } from "./listing-editor-draft";

const separator = " · ";
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const districts = options(propertyDistrictLabels).filter(item => propertyDistrictRegions[item.value] === BAKU);
const settlements = options(propertySettlementLabels).map(item => ({
  ...item, label: item.label.split(", ")[0],
}));
const landmarks = options(propertyLandmarkLabels);

export type PlaceChoice = "district" | "settlement" | "landmark";
type Places = Partial<Record<PlaceChoice, string>>;

function part(key: PlaceChoice, id: string) {
  if (key === "district") return propertyDistrictLabels[id];
  if (key === "landmark") return "Nişangah: " + propertyLandmarkLabels[id];
  const label = propertySettlementLabels[id].split(", ")[0];
  // Names such as Əhmədli and Sahil may also refer to metro stations.
  const districtCode = propertySettlementDistricts[id][0].slice(1);
  return label + (propertyNeighborhoods[districtCode]?.includes(label) ? " ərazisi" : " q.");
}

// Until dedicated place IDs are supported, reuse the actual location field.
// Decode only complete generated segments, never substrings of a user's street address.
export function propertyLocationEditor(draft: EditorDraft, fields: ListingFieldOption[], city: string) {
  if (!city || !isDomesticPropertyCategory(draft.data.category)) return;
  const field = fields.find(item => propertyLocationFields.some(id => id === item.id) && !item.options.length);
  const raw = field ? draft.fieldValues[field.id] ?? "" : draft.data.address;
  const pieces = raw.split(separator);
  const read = (key: PlaceChoice, list: typeof districts) => {
    const item = list.find(option => part(key, option.value) === pieces[0]);
    if (item) pieces.shift();
    return item?.value;
  };
  const districtOptions = city === BAKU ? districts : [];
  const district = read("district", districtOptions);
  const settlementOptions = city === BAKU && !district ? [] : settlements.filter(item =>
    propertySettlementRegions[item.value] === city && (!district || propertySettlementDistricts[item.value].includes(district)));
  const settlement = read("settlement", settlementOptions);
  const landmarkOptions = city === BAKU ? landmarks : [];
  const landmark = read("landmark", landmarkOptions);
  const street = pieces.join(separator);
  const selected = { district, settlement, landmark };

  function compose(places: Places, text: string) {
    return [places.district && part("district", places.district),
      places.settlement && part("settlement", places.settlement),
      places.landmark && part("landmark", places.landmark), text].filter(Boolean).join(separator);
  }
  function change(key: PlaceChoice, value: string) {
    const next = { ...selected, [key]: value };
    if (key === "district" && value !== district) next.settlement = undefined;
    return compose(next, street);
  }
  function write(current: EditorDraft, value: string): EditorDraft {
    return field ? { ...current, fieldValues: { ...current.fieldValues, [field.id]: value } }
      : { ...current, data: { ...current.data, address: value } };
  }
  const prefix = compose(selected, "");
  const max = field?.max;
  const streetLimit = max && max > 0 ? Math.max(0, max - (prefix ? prefix.length + separator.length : 0)) : undefined;
  return {
    streetLimit,
    field, street, selected, districtOptions, settlementOptions, landmarkOptions, change, write,
    withStreet: (text: string) => compose(selected, text),
  };
}
