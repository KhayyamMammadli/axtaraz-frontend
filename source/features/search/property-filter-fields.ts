export type PropertyFilterField = {
  id: number;
  label: string;
  kind: "transaction" | "building" | "propertyType" | "rooms" | "area" | "landArea";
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

// Option values are the form schema's `index` values, which the API expects for filtering.
const propertyFields: Readonly<Record<string, readonly PropertyFilterField[]>> = {
  "79": [
    { id: 69, label: "Elan növü", kind: "transaction", options: { "3722": "Satılır", "3724": "Kirayə verilir" } },
    { id: 71, label: "Bina tipi", kind: "building", options: { "3849": "Yeni tikili", "3850": "Köhnə tikili" } },
    rooms,
    { id: 72, label: "Sahə, m²", kind: "area" },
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
