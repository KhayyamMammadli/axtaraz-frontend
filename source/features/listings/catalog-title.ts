// Display-only corrections for legacy category labels. The catalog IDs stay unchanged.
const corrections = new Map([
  ["Elektroika", "Elektronika"],
  ["Ehtiyyat Hissəsləri və Aksessuarlar", "Ehtiyat hissələri və aksesuarlar"],
]);

export function normalizeCatalogTitle(title: string): string {
  if (!title.includes("/")) return corrections.get(title) ?? title;
  // Product options also include the parent category, e.g. "Elektroika / Telefonlar".
  return title.split(/(\s*\/\s*)/).map(part => corrections.get(part) ?? part).join("");
}
