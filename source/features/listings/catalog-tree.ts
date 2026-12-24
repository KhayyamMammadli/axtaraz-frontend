import { hasPostingTopics, otherChoice, otherLabel } from "./catalog-additions";
import { isGeneralCategory } from "./category-choices";

// image: the category image of the API (storage.axtar.az), null when the panel has none
export type CatalogCategory = { id: number; title: string; slug?: string | null; image?: string | null; count: number; children: CatalogCategory[]; href?: string; iconId?: number; photoKey?: string; topicKey?: string };
export const REAL_ESTATE_CATEGORY = 3;

export const categoryHref = (id: number) => `/full-search?category=${id}`;

export function findCategoryPath(categories: CatalogCategory[], id: string): CatalogCategory[] {
  for (const category of categories) {
    if (String(category.id) === id) return [category];
    const path = findCategoryPath(category.children, id);
    if (path.length) return [category, ...path];
  }
  return [];
}

/** Include every descendant even if the selected branch starts below the root. */
export function flattenCategories(nodes: CatalogCategory[]): CatalogCategory[] {
  return nodes.flatMap(node => [node, ...flattenCategories(node.children)]);
}

export function categoryScopeIds(tree: CatalogCategory[], id: number) {
  const branch = findCategoryPath(tree, String(id)).at(-1);
  return new Set(branch ? flattenCategories([branch]).map(node => node.id) : [id]);
}

/** Generic leaves are shared by many branches. Keep a single, unambiguous page heading. */
export function searchCategory(path: readonly CatalogCategory[]) {
  const leaf = path.at(-1);
  const parent = path.at(-2);
  if (!leaf || !parent) return leaf;
  if (isGeneralCategory(leaf.title)) return { ...leaf, title: otherLabel(leaf.id) ?? parent.title };
  if (leaf.title !== "Digər") return leaf;
  return { ...leaf, title: parent.title + " · " + leaf.title };
}

// Retain the raw tree for ID matching and old links. Only change the navigation.
export function categoryChildren(children: CatalogCategory[]) {
  return children.flatMap(item => {
    if (!isGeneralCategory(item.title)) return [item];
    const title = otherLabel(item.id);
    if (!title) return [];
    const filter = hasPostingTopics(item.id) ? "&adx_topic=other" : "";
    return [{ ...item, title, href: categoryHref(item.id) + filter }];
  }).sort((a, b) => Number(otherChoice(a.title)) - Number(otherChoice(b.title)));
}
