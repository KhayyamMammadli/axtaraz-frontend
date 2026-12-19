import { orderRootCategories } from "@/features/listings/catalog-order";
import type { CatalogCategory } from "@/features/listings/catalog-tree";

// The 28 public navigation destinations. No inventory, counts or child categories are fabricated.
const rootLabels = [
  "Nəqliyyat", "Elektronika", "Daşınmaz əmlak", "Xidmətlər", "Telefonlar", "Şəxsi əşyalar",
  "Kompüterlər", "Ev və bağ", "Məişət texnikası", "Təmir və tikinti", "Zoo məhsulları", "Bazarlıq",
  "Avadanlıqlar", "Ehtiyat hissələri", "Geyimlər", "Gözəllik və sağlamlıq", "Hobbi və asudə",
  "İş elanları", "Outlet", "İtmiş əşyalar", "Uşaq üçün", "Heyvanlar", "Hazır bizneslər",
  "Tibbi məhsullar", "Zinət əşyaları", "Restoran və kafe", "Qida məhsulları", "İdman və əyləncə",
];

export type HomeCategory = { id: number; title: string; image?: string | null };

export function homeCategories(tree: readonly CatalogCategory[]): HomeCategory[] {
  const active = tree.filter(item => item.id > 0 && item.title.trim());
  const source = active.length ? active : rootLabels.map((title, index) => ({
    id: index + 1, title, children: [], count: 0,
  }));
  return orderRootCategories(source).map(({ id, title, image }) => ({ id, title: rootLabels[id - 1] || title, ...(image ? { image } : {}) }));
}
