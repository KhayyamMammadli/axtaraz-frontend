export const APARTMENTS_CATEGORY = "79";
export const HOUSES_CATEGORY = "80";
export const LAND_CATEGORY = "81";
export const PREMISES_CATEGORY = "82";
export const GARAGES_CATEGORY = "83";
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
  id: number | "floor" | "building_floors" | "floor_position" | "deed" | "repair" | "furnished" | "office_building";
  label: string;
  kind: "transaction" | "rentPeriod" | "building" | "propertyType" | "rooms" | "area" | "landArea" | "floor" | "buildingFloors" | "floorPosition" | "deed" | "repair" | "furnished" | "officeBuilding";
  requires?: { id: number; value: string };
  options?: Record<string, string>;
  native?: false;
};

const rooms: PropertyFilterField = {
  id: 73,
  label: "Otaq sayı",
  kind: "rooms",
  options: Object.fromEntries(Array.from({ length: 20 }, (_, index) => [String(index + 1), String(index + 1)])),
};

const areaWithoutFormField: PropertyFilterField = { id: 72, label: "Sahə, m²", kind: "area", native: false };
const deed: PropertyFilterField = { id: "deed", label: "Çıxarış", kind: "deed", native: false, options: { yes: "Var", no: "Yoxdur" } };
const floor: PropertyFilterField = { id: "floor", label: "Mərtəbə", kind: "floor", native: false };
const repair: PropertyFilterField = { id: "repair", label: "Təmir", kind: "repair", native: false, options: { renovated: "Təmirli", unrenovated: "Təmirsiz" } };
const officeScope = { id: PREMISES_TYPE_FIELD, value: OFFICE_OPTION };
const apartmentRentalScope = { id: APARTMENT_TRANSACTION_FIELD, value: APARTMENT_RENT_OPTION };

// Numeric option keys follow the ad form schema. Named IDs are search filters for existing listing text.
const propertyFields: Readonly<Record<string, readonly PropertyFilterField[]>> = {
  [APARTMENTS_CATEGORY]: [
    { id: APARTMENT_TRANSACTION_FIELD, label: "Elan növü", kind: "transaction", options: { [APARTMENT_SALE_OPTION]: "Satılır", [APARTMENT_RENT_OPTION]: "Kirayə verilir" } },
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
    repair,
  ],
  [HOUSES_CATEGORY]: [
    { id: HOUSE_TRANSACTION_FIELD, label: "Elan növü", kind: "transaction", options: { [HOUSE_SALE_OPTION]: "Satış", [HOUSE_RENT_OPTION]: "Kirayə" } },
    {
      id: RENT_PERIOD_FIELD, label: "Kirayə müddəti", kind: "rentPeriod", options: RENT_PERIODS,
      requires: { id: HOUSE_TRANSACTION_FIELD, value: HOUSE_RENT_OPTION },
    },
    { id: 75, label: "Əmlakın növü", kind: "propertyType", options: { "7431": "Həyət evi", "7432": "Bağ evi", "7433": "Villa" } },
    rooms,
    { id: 77, label: "Evin sahəsi, m²", kind: "area" },
    { id: 78, label: "Həyətin sahəsi, sot", kind: "landArea", native: false },
    deed,
    repair,
  ],
  [LAND_CATEGORY]: [
    { id: 78, label: "Sahə, sot", kind: "landArea" },
    deed,
  ],
  [PREMISES_CATEGORY]: [
    { id: 81, label: "Elan növü", kind: "transaction", options: { "4162": "Satılır", "4163": "İcarəyə verilir" } },
    { id: PREMISES_TYPE_FIELD, label: "Əmlakın növü", kind: "propertyType", options: { [OFFICE_OPTION]: "Ofis", "4166": "Obyekt", "4167": "Mağaza" } },
    areaWithoutFormField,
    { ...rooms, native: false, requires: officeScope },
    {
      id: "office_building", label: "Bina tipi", kind: "officeBuilding", native: false, requires: officeScope,
      options: { business_center: "Biznes mərkəzi", apartment: "Ev / Mənzil", villa: "Villa" },
    },
    floor,
    repair,
  ],
  [GARAGES_CATEGORY]: [areaWithoutFormField],
  [FOREIGN_PROPERTY_CATEGORY]: [
    { id: 82, label: "Elan növü", kind: "transaction", options: { "3873": "Satış", "3874": "Kirayə", "3875": "İcarə" } },
    { id: 83, label: "Sahə, m²", kind: "area" },
  ],
};

export function getPropertyFilterFields(categoryId?: string): readonly PropertyFilterField[] {
  if (!categoryId || !Object.hasOwn(propertyFields, categoryId)) return [];
  return propertyFields[categoryId];
}

type PropertyFilterLayout = { quick: readonly string[]; primary: readonly string[] };

const propertyFilterLayouts: Readonly<Record<string, PropertyFilterLayout>> = {
  [APARTMENTS_CATEGORY]: {
    quick: ["a69", "a70", "price", "a73", "location"],
    primary: ["a69", "a70", "price", "a73", "r72", "a71", "location"],
  },
  [HOUSES_CATEGORY]: {
    quick: ["a76", "a70", "price", "a75", "r78", "location"],
    primary: ["a76", "a70", "a75", "price", "a73", "r77", "r78", "location"],
  },
  [LAND_CATEGORY]: {
    quick: ["price", "r78", "location"],
    primary: ["price", "r78", "location", "adeed"],
  },
  [GARAGES_CATEGORY]: {
    quick: ["price", "r72", "location"],
    primary: ["price", "r72", "location"],
  },
  [PREMISES_CATEGORY]: {
    quick: ["a80", "price", "a81", "a73", "r72", "location"],
    primary: ["a80", "a81", "price", "a73", "aoffice_building", "r72", "location"],
  },
  [FOREIGN_PROPERTY_CATEGORY]: {
    quick: ["a82", "price", "r83"],
    primary: ["a82", "price", "r83", "seller"],
  },
};

export function getPropertyFilterLayout(categoryId?: string) {
  return categoryId && Object.hasOwn(propertyFilterLayouts, categoryId) ? propertyFilterLayouts[categoryId] : undefined;
}

export function isPropertyCategory(categoryId?: string) {
  return categoryId === "3" || categoryId === "31" || getPropertyFilterFields(categoryId).length > 0;
}
