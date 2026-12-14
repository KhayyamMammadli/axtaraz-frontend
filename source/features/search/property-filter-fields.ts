export const APARTMENTS_CATEGORY = "79";
export const APARTMENT_TRANSACTION_FIELD = 69;
export const APARTMENT_SALE_OPTION = "3722";
export const APARTMENT_RENT_OPTION = "3724";
export const RENT_PERIOD_FIELD = 70;
export const RENT_PERIODS = { daily: "Günlük", monthly: "Aylıq" } as const;

export type PropertyFilterField = {
  id: number | "floor" | "floor_position" | "deed";
  label: string;
  kind: "transaction" | "rentPeriod" | "building" | "propertyType" | "rooms" | "area" | "landArea" | "floor" | "floorPosition" | "deed";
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

// Numeric option keys follow the ad form schema. Named IDs are search filters for existing listing text.
const propertyFields: Readonly<Record<string, readonly PropertyFilterField[]>> = {
  [APARTMENTS_CATEGORY]: [
    { id: APARTMENT_TRANSACTION_FIELD, label: "Elan növü", kind: "transaction", options: { [APARTMENT_SALE_OPTION]: "Satılır", [APARTMENT_RENT_OPTION]: "Kirayə verilir" } },
    {
      id: RENT_PERIOD_FIELD, label: "Kirayə müddəti", kind: "rentPeriod", options: RENT_PERIODS,
      requires: { id: APARTMENT_TRANSACTION_FIELD, value: APARTMENT_RENT_OPTION },
    },
    { id: 71, label: "Bina tipi", kind: "building", options: { "3849": "Yeni tikili", "3850": "Köhnə tikili" } },
    rooms,
    { id: 72, label: "Sahə, m²", kind: "area" },
    { id: "floor", label: "Mərtəbə", kind: "floor", native: false },
    {
      id: "floor_position", label: "Mərtəbə seçimi", kind: "floorPosition", native: false,
      options: { "not-first": "1-ci olmasın", "not-last": "Ən üst olmasın", "only-last": "Yalnız ən üst" },
    },
    { id: "deed", label: "Çıxarış", kind: "deed", native: false, options: { yes: "Var", no: "Yoxdur" } },
  ],
  "80": [
    { id: 76, label: "Elan növü", kind: "transaction", options: { "3869": "Satış", "3870": "Kirayə" } },
    { id: 75, label: "Əmlakın növü", kind: "propertyType", options: { "7431": "Həyət evi", "7432": "Bağ evi", "7433": "Villa" } },
    rooms,
    { id: 77, label: "Sahə, m²", kind: "area" },
    { id: 78, label: "Həyətin sahəsi, sot", kind: "landArea", native: false },
  ],
  "81": [
    { id: 78, label: "Sahə, sot", kind: "landArea" },
  ],
  "82": [
    { id: 81, label: "Elan növü", kind: "transaction", options: { "4162": "Satılır", "4163": "İcarəyə verilir" } },
    { id: 80, label: "Əmlakın növü", kind: "propertyType", options: { "4165": "Ofis", "4166": "Obyekt", "4167": "Mağaza" } },
    areaWithoutFormField,
  ],
  "83": [areaWithoutFormField],
  "84": [
    { id: 82, label: "Elan növü", kind: "transaction", options: { "3873": "Satış", "3874": "Kirayə", "3875": "İcarə" } },
    { id: 83, label: "Sahə, m²", kind: "area" },
  ],
};

export function getPropertyFilterFields(categoryId?: string): readonly PropertyFilterField[] {
  if (!categoryId || !Object.hasOwn(propertyFields, categoryId)) return [];
  return propertyFields[categoryId];
}

export function isPropertyCategory(categoryId?: string) {
  return categoryId === "3" || categoryId === "31" || getPropertyFilterFields(categoryId).length > 0;
}
