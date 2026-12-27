import {
  BAKU, canonicalPropertyRegion, propertyDistrictLabels, propertyDistrictRegions, propertyLandmarkLabels, propertyLocationFields,
  propertySettlementDistricts, propertySettlementLabels, propertySettlementRegions,
} from "@/features/search/property-geography";
import { propertyNeighborhoods } from "@/features/search/property-geography-data";
import { isDomesticPropertyCategory } from "@/features/search/property-filter-fields";
import { isServiceCategory } from "@/features/search/service-filters";
import type { ListingFieldOption } from "./edit-api";
import type { EditorDraft } from "./listing-editor-draft";

const separator = " · ";
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const districts = options(propertyDistrictLabels).filter(item => propertyDistrictRegions[item.value] === BAKU);
const settlements = options(propertySettlementLabels).map(item => ({
  ...item, label: item.label.split(", ")[0],
}));
const landmarks = options(propertyLandmarkLabels);

// The city list currently has Xırdalan but lacks a separate Abşeron option.
// Use the same region as property search and retain the server's actual city ID.
export function listingCityOptions<T extends { label: string }>(category: string, cities: T[]): (T & { region?: string })[] {
  if (!isDomesticPropertyCategory(category) || cities.some(city => city.label === "Abşeron")) return cities;
  return cities.map(city => city.label === "Xırdalan" ? { ...city, label: "Xırdalan (Abşeron)", region: canonicalPropertyRegion(city.label) } : city);
}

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
  const category = draft.data.category;
  const domestic = isDomesticPropertyCategory(category);
  const workplace = category === "165";
  const supportsLocations = domestic || workplace || isServiceCategory(category) || ["54", "116", "48"].includes(category);
  const field = fields.find(item => !item.options.length && (
    (domestic && propertyLocationFields.some(id => id === item.id)) || (workplace && item.id === 143)
  ));
  if (!supportsLocations) return;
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
  // Older ads may carry a separate street and a manually entered area. Keep both
  // visible and leave their original values intact until the user edits the address.
  const detail = pieces.join(separator);
  const address = field && draft.data.address !== raw ? draft.data.address : "";
  const street = [...new Set([detail, address].filter(Boolean))].join(separator);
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
  function write(current: EditorDraft, value: string, nextStreet = street): EditorDraft {
    if (!field) return { ...current, data: { ...current.data, address: value } };
    // Keep the searchable area in its original field. When no area is selected,
    // the street itself satisfies the required location field.
    const suffix = separator + nextStreet;
    const area = !workplace && nextStreet && value.endsWith(suffix) && value !== nextStreet
      ? value.slice(0, -suffix.length) : value;
    return {
      ...current, data: { ...current.data, address: nextStreet },
      fieldValues: { ...current.fieldValues, [field.id]: area },
    };
  }
  const prefix = compose(selected, "");
  const max = field?.max;
  const streetLimit = max && max > 0 ? Math.max(0, max - (prefix ? prefix.length + separator.length : 0)) : undefined;
  return {
    streetLimit, prefix,
    field, street, selected, districtOptions, settlementOptions, landmarkOptions, change, write,
    withStreet: (text: string) => compose(selected, text),
  };
}

// A city change invalidates every dependent location, including hidden drafts
// left over from a different property type.
export function changeListingCity(draft: EditorDraft, city: string): EditorDraft {
  if (draft.data.city === city) return draft;
  const fieldValues = { ...draft.fieldValues };
  if (draft.data.city) {
    for (const id of [...propertyLocationFields, 143]) delete fieldValues[id];
  }
  return {
    ...draft, fieldValues, subway: "", coordinates: draft.data.city ? null : draft.coordinates,
    data: { ...draft.data, city, address: draft.data.city ? "" : draft.data.address },
  };
}
