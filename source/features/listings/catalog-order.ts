import type { CatalogCategory } from "./catalog-tree";

// Stable navigation across the homepage, catalog and search. Test inventory is not a demand signal.
const rootOrder = [
  2, 1, 8, 3,      // Elektronika, Nəqliyyat, Ev və bağ, Daşınmaz əmlak
  4, 6, 9, 18,     // Xidmətlər, Şəxsi əşyalar, Məişət texnikası, İş elanları
  5, 14, 17, 21,   // Telefonlar, Ehtiyat hissələri, Hobbi, Uşaq üçün
  22, 10, 7, 13,   // Heyvanlar, Təmir, Kompüterlər, Avadanlıqlar
  15, 16, 28, 25,  // Geyim, Gözəllik, İdman, Zinət əşyaları
  23, 27, 26, 11,  // Hazır bizneslər, Qida, Restoranlar, Zoo
  24, 12, 19, 20,  // Tibb, Bazarlıq, Outlet, İtmiş əşyalar
];
const rank = new Map(rootOrder.map((id, index) => [id, index]));

export function orderRootCategories(categories: readonly CatalogCategory[]) {
  const priority = (item: CatalogCategory) => rank.get(item.id) ?? rootOrder.length;
  return [...categories].sort((a, b) => priority(a) - priority(b));
}
