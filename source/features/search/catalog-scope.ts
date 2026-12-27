export const LOST_ITEMS = "116";
export const DATING_CATEGORY = "135";
export const AGE_FIELD = "form_125";

export function datingPrimaryFields(keys: readonly string[]) {
  const choice = (id: number) => keys.includes("aform_" + id) ? "aform_" + id : "a" + id;
  const age = keys.includes("r" + AGE_FIELD) ? "r" + AGE_FIELD : "r125";
  return [choice(123), age, "location", choice(124)];
}

export const ageLimits = { min: 18, max: 80 };

export function usesCatalogForm(id?: string) {
  // Dedicated editors for services, electronics and lost items own their own fields.
  return !!id && Object.hasOwn(formFields, id);
}

export function isCatalogAttribute(id: string) {
  return /^(?:form_|text_|lost_)/.test(id);
}

// Public form-elements/inputs IDs per leaf. Parsing runs before the asynchronous
// facet response, so reject stale fields from another category even on shared URLs.
// Only merchandise leaves use the generic condition and delivery checkboxes.
// Other generic leaves (jobs, lost items, restaurants) receive the same
// placeholders from the API even though they are not product categories.
const generalGoods = new Set(["34", "36", "37", "38", "39", "40", "41", "42",
  "43", "44", "45", "47", "49", "52", "53", "55"]);
const formFields: Readonly<Record<string, readonly number[]>> = {
  ...Object.fromEntries([...generalGoods].map(id => [id, [8, 9]])),
  28: [7, 8, 9],
  111: [94, 95, 96, 65, 97, 98, 8, 9],
  112: [99, 46, 100, 8, 9],
  113: [101, 46, 102, 8, 9],
  114: [103, 8, 9],
  115: [104, 8, 9],
  117: [105, 8, 9],
  118: [106, 46, 107, 8, 9],
  119: [108, 46, 107, 9],
  120: [109, 8, 9],
  121: [110, 46, 8, 9],
  122: [111, 46, 8, 9],
  123: [112, 8, 9],
  124: [113, 46, 8, 9],
  125: [114, 8, 9],
  126: [115, 9],
  127: [116, 9, 8],
  128: [117, 9],
  129: [7, 8, 9],
  130: [118, 8, 9],
  131: [119, 9],
  132: [120, 8, 9],
  133: [121, 9],
  134: [122, 8, 9],
  135: [123, 124, 125],
  136: [126],
  137: [127, 8, 9],
  138: [128, 95, 65, 9, 8],
  139: [129, 8, 9],
  140: [130, 8, 9],
  141: [9, 8],
  142: [9, 8],
  143: [8, 9],
  144: [131, 9, 8],
  145: [8, 9],
  146: [8, 9],
  147: [132, 8, 9],
  148: [133, 8, 9],
  149: [9, 8],
  150: [8, 9],
  151: [9],
  152: [8, 9],
  153: [9],
  154: [9],
  155: [134, 9],
  156: [135, 9],
  157: [9],
  158: [136, 9],
  159: [9],
  160: [9],
  161: [9],
  162: [9],
  163: [9],
  164: [9],
  165: [137, 138, 139, 140, 141, 142, 143, 144],
  166: [145, 138, 146, 147, 148, 144],
};
const textFields = new Set([46, 65, 95, 96, 97, 98, 100, 102, 107, 138, 143]);

export function hasCatalogField(categoryId: string | undefined, id: number) {
  return !!categoryId && Object.hasOwn(formFields, categoryId) && formFields[categoryId].includes(id);
}

export function catalogFieldKey(categoryId: string | undefined, id: number) {
  if (!hasCatalogField(categoryId, id)) return undefined;
  return textFields.has(id) ? `text_${id}` : `form_${id}`;
}

// Unrelated test ads can expose the operating system facet on personal goods,
// home and appliance categories. Scope both the parent and its «Ümumi» branch.
const unrelatedOsCategories = new Set(["6", "34", "8", "36", "9", "37"]);

export function supportsIndexedFacet(categoryId: string | undefined, id: number, applied: boolean) {
  if (categoryId === LOST_ITEMS) return false;
  if (categoryId && usesCatalogForm(categoryId) && !generalGoods.has(categoryId)) return hasCatalogField(categoryId, id);
  return applied || id !== 2 || !categoryId || !unrelatedOsCategories.has(categoryId);
}
