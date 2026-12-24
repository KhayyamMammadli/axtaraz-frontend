import { reviewImport, type Product, type SheetRow } from "./shop-trial";

// Only match products already in this workspace. Never import names, stock or new codes.
export function priceReview(rows: SheetRow[], products: Product[], reserved: Set<string>) {
  const counts = new Map<string, number>();
  const record = (sku: string) => counts.set(sku, (counts.get(sku) ?? 0) + 1);
  const parsed = reviewImport(rows, []);
  for (const {product} of parsed) record(product.sku);
  const known = new Map(products.map(item => [item.sku, item]));
  const ambiguous = new Set<string>();
  if (known.size < products.length) {
    const seen = new Set<string>();
    for (const {sku} of products) {
      if (seen.has(sku)) ambiguous.add(sku);
      seen.add(sku);
    }
  }
  return parsed.map(({line, product, errors}) => {
    const {sku, price} = product;
    const current = known.get(sku);
    const issue = counts.get(sku)! > 1 || ambiguous.has(sku) ? "Kod təkrarlanır" :
      errors[0] || (!current ? "Kod tapılmadı" :
      current.title.trim() !== product.title ? "Məhsulun adı fərqlidir" :
      price === current.price ? "Qiymət dəyişməyib" :
      reserved.has(sku) ? "Məhsul səbətdədir" : "");
    return {line, sku, title: product.title, before: current?.price, price, issue};
  });
}
