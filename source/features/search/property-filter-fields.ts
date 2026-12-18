import { propertyDocuments } from "./property-record";
import { AD_TYPES } from "@/features/listings/ad-types";
import { REAL_ESTATE_CATEGORY } from "@/features/listings/catalog-tree";
import { PROPERTY_DISTRICT_FIELD, PROPERTY_LANDMARK_FIELD, PROPERTY_SETTLEMENT_FIELD, propertyDistrictLabels, propertyLandmarkLabels, propertySettlementLabels } from "./property-geography";

const GENERAL_PROPERTY_CATEGORY = "31";
export const APARTMENTS_CATEGORY = "79";
export const HOUSES_CATEGORY = "80";
export const LAND_CATEGORY = "81";
export const PREMISES_CATEGORY = "82";
export const GARAGES_CATEGORY = "83";
export const GARAGE_TRANSACTION_FIELD = "garage_transaction";
export const FOREIGN_PROPERTY_CATEGORY = "84";
export const PREMISES_TYPE_FIELD = 80;
export const OFFICE_OPTION = "4165";
export const HOUSE_TRANSACTION_FIELD = 76;
export const HOUSE_SALE_OPTION = "3869";
export const HOUSE_RENT_OPTION = "3870";
export const APARTMENT_TRANSACTION_FIELD = 69;
export const APARTMENT_SALE_OPTION = "3722";
export const APARTMENT_RENT_OPTION = "3724";
export const RENT_PERIOD_FIELD = 70;
export const RENT_PERIODS = { daily: "Günlük", monthly: "Aylıq" } as const;

export type PropertyFilterField = {
  id: number | "property_intent" | "property_utilities" | "floor" | "building_floors" | "floor_position" | "document_type" | "deed" | "repair" | "finish" | "furnished" | "office_building"
    | typeof GARAGE_TRANSACTION_FIELD | typeof PROPERTY_DISTRICT_FIELD | typeof PROPERTY_SETTLEMENT_FIELD | typeof PROPERTY_LANDMARK_FIELD;
  label: string;
  kind: "intent" | "utilities" | "transaction" | "rentPeriod" | "building" | "propertyType" | "rooms" | "area" | "landArea" | "floor" | "buildingFloors" | "floorPosition" | "document" | "deed" | "repair" | "finish" | "furnished" | "officeBuilding" | "district" | "settlement" | "landmark";
  requires?: { id: number; value: string };
  options?: Record<string, string>;
  native?: false;
};

const intent: PropertyFilterField = {
  id: "property_intent", label: "Elan növü", kind: "intent", native: false,
  options: { [AD_TYPES.OFFER]: "Təklif edilir", [AD_TYPES.WANTED]: "Axtarılır" },
};

const rooms: PropertyFilterField = {
  id: 73,
  label: "Otaq sayı",
  kind: "rooms",
  options: { ...Object.fromEntries(Array.from({ length: 20 }, (_, index) => [String(index + 1), String(index + 1)])), "5plus": "5+" },
};

const areaWithoutFormField: PropertyFilterField = { id: 72, label: "Sahə, m²", kind: "area", native: false };
const deed: PropertyFilterField = { id: "deed", label: "Çıxarış", kind: "deed", native: false, options: { yes: "Var", no: "Yoxdur" } };
const floor: PropertyFilterField = { id: "floor", label: "Mərtəbə", kind: "floor", native: false };
const repair: PropertyFilterField = { id: "repair", label: "Təmir", kind: "repair", native: false, options: { renovated: "Təmirli", unrenovated: "Təmirsiz" } };
const officeScope = { id: PREMISES_TYPE_FIELD, value: OFFICE_OPTION };
const apartmentRentalScope = { id: APARTMENT_TRANSACTION_FIELD, value: APARTMENT_RENT_OPTION };

// Numeric option keys follow the ad form schema. Named IDs also use other listing data.
const propertyFields: Readonly<Record<string, readonly PropertyFilterField[]>> = {
  [REAL_ESTATE_CATEGORY]: [intent],
  [GENERAL_PROPERTY_CATEGORY]: [intent],
  [APARTMENTS_CATEGORY]: [
    intent,
    { id: APARTMENT_TRANSACTION_FIELD, label: "Əməliyyat", kind: "transaction", options: { [APARTMENT_SALE_OPTION]: "Satış", [APARTMENT_RENT_OPTION]: "Kirayə" } },
    {
      id: RENT_PERIOD_FIELD, label: "Kirayə müddəti", kind: "rentPeriod", options: RENT_PERIODS,
      requires: apartmentRentalScope,
    },
    {
      id: "furnished", label: "Əşya vəziyyəti", kind: "furnished", native: false, requires: apartmentRentalScope,
      options: { yes: "Əşyalı", no: "Əşyasız" },
    },
    { id: 71, label: "Bina tipi", kind: "building", options: { "3849": "Yeni tikili", "3850": "Köhnə tikili" } },
    rooms,
    { id: 72, label: "Sahə, m²", kind: "area" },
    floor,
    { id: "building_floors", label: "Binanın mərtəbə sayı", kind: "buildingFloors", native: false },
    {
      id: "floor_position", label: "Mərtəbə seçimi", kind: "floorPosition", native: false,
      options: { "not-first": "1-ci olmasın", "not-last": "Ən üst olmasın", "only-last": "Yalnız ən üst" },
    },
    deed,
    { id: "document_type", label: "Sənəd növü", kind: "document", native: false, options: propertyDocuments },
    repair,
    { id: "finish", label: "Dəqiqləşdir", kind: "finish", native: false,
      options: { fresh: "Yeni təmirli", plaster: "Suvaqlı (podmayak)" } },
  ],
  [HOUSES_CATEGORY]: [
    intent,
    { id: HOUSE_TRANSACTION_FIELD, label: "Əməliyyat", kind: "transaction", options: { [HOUSE_SALE_OPTION]: "Satış", [HOUSE_RENT_OPTION]: "Kirayə" } },
    {
      id: RENT_PERIOD_FIELD, label: "Kirayə müddəti", kind: "rentPeriod", options: RENT_PERIODS,
      requires: { id: HOUSE_TRANSACTION_FIELD, value: HOUSE_RENT_OPTION },
    },
    { id: 75, label: "Əmlakın növü", kind: "propertyType", options: { "7431": "Həyət evi", "7432": "Bağ evi", "7433": "Villa" } },
    rooms,
    { id: 77, label: "Evin sahəsi, m²", kind: "area" },
    { id: 78, label: "Həyətin sahəsi, sot", kind: "landArea", native: false },
    {
      id: "property_utilities", label: "Kommunal xətlər", kind: "utilities", native: false,
      options: { gas: "Qaz", water: "Su", electricity: "İşıq" },
    },
    deed,
    repair,
  ],
  [LAND_CATEGORY]: [
    intent,
    { id: 78, label: "Sahə, sot", kind: "landArea" },
    deed,
  ],
  [PREMISES_CATEGORY]: [
    intent,
    { id: 81, label: "Əməliyyat", kind: "transaction", options: { "4162": "Satış", "4163": "Kirayə" } },
    { id: PREMISES_TYPE_FIELD, label: "Əmlakın növü", kind: "propertyType", options: { [OFFICE_OPTION]: "Ofis", "4166": "Obyekt", "4167": "Mağaza" } },
    areaWithoutFormField,
    { ...rooms, native: false, requires: officeScope },
    {
      id: "office_building", label: "Bina tipi", kind: "officeBuilding", native: false, requires: officeScope,
      options: { business_center: "Biznes mərkəzi", apartment: "Ev / Mənzil", villa: "Villa" },
    },
    floor,
    deed,
    repair,
  ],
  [GARAGES_CATEGORY]: [
    intent,
    { id: GARAGE_TRANSACTION_FIELD, label: "Əməliyyat", kind: "transaction", native: false, options: { sale: "Satış", rent: "Kirayə" } },
    areaWithoutFormField,
  ],
  [FOREIGN_PROPERTY_CATEGORY]: [
    intent,
    { id: 82, label: "Əməliyyat", kind: "transaction", options: { "3873": "Satış", "3874": "Kirayə", "3875": "İcarə" } },
    { id: 83, label: "Sahə, m²", kind: "area" },
  ],
};

const domesticLocationFields: readonly PropertyFilterField[] = [
  { id: PROPERTY_DISTRICT_FIELD, label: "Rayon", kind: "district", native: false, options: propertyDistrictLabels },
  { id: PROPERTY_SETTLEMENT_FIELD, label: "Qəsəbə", kind: "settlement", native: false, options: propertySettlementLabels },
  { id: PROPERTY_LANDMARK_FIELD, label: "Nişangah", kind: "landmark", native: false, options: propertyLandmarkLabels },
];

export function getPropertyFilterFields(categoryId?: string): readonly PropertyFilterField[] {
  if (!categoryId || !Object.hasOwn(propertyFields, categoryId)) return [];
  return categoryId === FOREIGN_PROPERTY_CATEGORY ? propertyFields[categoryId] : [...propertyFields[categoryId], ...domesticLocationFields];
}

type PropertyFilterLayout = { quick: readonly string[]; primary: readonly string[] };

const generalPropertyLayout: PropertyFilterLayout = {
  quick: ["price", "aproperty_intent", "location"],
  primary: ["price", "aproperty_intent", "location", "seller"],
};

const propertyFilterLayouts: Readonly<Record<string, PropertyFilterLayout>> = {
  [REAL_ESTATE_CATEGORY]: generalPropertyLayout,
  [GENERAL_PROPERTY_CATEGORY]: generalPropertyLayout,
  [APARTMENTS_CATEGORY]: {
    quick: ["aproperty_intent", "a69", "location", "a70", "price", "a73"],
    primary: ["aproperty_intent", "a69", "location", "a70", "price", "a73", "r72", "a71"],
  },
  [HOUSES_CATEGORY]: {
    quick: ["aproperty_intent", "a76", "a70", "price", "a75", "r78", "location"],
    primary: ["aproperty_intent", "a76", "a70", "a75", "price", "location", "a73", "r77", "r78"],
  },
  [LAND_CATEGORY]: {
    quick: ["price", "r78", "aproperty_intent", "location"],
    primary: ["price", "r78", "location", "aproperty_intent", "adeed"],
  },
  [GARAGES_CATEGORY]: {
    quick: [`a${GARAGE_TRANSACTION_FIELD}`, "aproperty_intent", "price", "r72", "location"],
    primary: [`a${GARAGE_TRANSACTION_FIELD}`, "aproperty_intent", "price", "r72", "location"],
  },
  [PREMISES_CATEGORY]: {
    quick: ["a80", "price", "aproperty_intent", "a81", "a73", "r72", "location"],
    primary: ["a80", "aproperty_intent", "a81", "price", "location", "a73", "r72"],
  },
  [FOREIGN_PROPERTY_CATEGORY]: {
    quick: ["aproperty_intent", "a82", "price", "r83"],
    primary: ["aproperty_intent", "a82", "price", "r83", "seller"],
  },
};

export function getPropertyFilterLayout(categoryId?: string) {
  if (!categoryId || !Object.hasOwn(propertyFilterLayouts, categoryId)) return;
  const layout = propertyFilterLayouts[categoryId];
  return categoryId === FOREIGN_PROPERTY_CATEGORY ? layout : {
    ...layout, quick: ["location", ...layout.quick.filter(key => key !== "location")],
  };
}

export function isPropertyCategory(categoryId?: string) {
  return getPropertyFilterFields(categoryId).length > 0;
}

export function isDomesticPropertyCategory(categoryId?: string) {
  return categoryId !== FOREIGN_PROPERTY_CATEGORY && isPropertyCategory(categoryId);
}
