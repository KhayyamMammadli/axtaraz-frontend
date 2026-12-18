export function isJobCategory(categoryId?: string) {
  return categoryId === "18" || categoryId === "46" || categoryId === "165" || categoryId === "166";
}

export function priceMatchesRange(value: number | undefined, filters: { priceFrom?: string; priceTo?: string }) {
  if (!filters.priceFrom && !filters.priceTo) return true;
  return value !== undefined && Number.isFinite(value)
    && value >= Number(filters.priceFrom || 0) && value <= Number(filters.priceTo || Infinity);
}

export function comparePrices(left: number | undefined, right: number | undefined, sort: "cheap" | "expensive") {
  if (left === undefined) return right === undefined ? 0 : 1;
  if (right === undefined) return -1;
  return sort === "cheap" ? left - right : right - left;
}

export function removePriceLabel(label: string) {
  return label === "Maaş" ? "Maaşı sil" : "Qiyməti sil";
}

const groupedPrice = /^\d{1,3}(?:[. \u00a0\u202f]\d{3})+$/;
const plainPrice = /^\d+(?:[.,]\d+)?$/;

export function wholePriceFromInput(value: string) {
  const amount = value.trim().replace(/\s*₼$/, "");
  if (/^\d+$/.test(amount) || groupedPrice.test(amount)) return amount.replace(/[. \u00a0\u202f]/g, "");
}

export function normalizeSearchPrice(value?: string) {
  const amount = value?.trim() ?? "";
  const normalized = plainPrice.test(amount) ? amount.replace(",", ".") : wholePriceFromInput(amount);
  return normalized && Number.isFinite(Number(normalized)) ? normalized : undefined;
}

export function priceRangeError({ min, max }: { min: string; max: string }, label = "Qiymət") {
  const from = normalizeSearchPrice(min);
  const to = normalizeSearchPrice(max);
  if ((min.trim() && !from) || (max.trim() && !to)) return label === "Maaş" ? "Maaşı rəqəmlə yazın." : "Qiyməti rəqəmlə yazın.";
  if (from !== undefined && to !== undefined && Number(from) > Number(to)) {
    return label === "Maaş" ? "Minimum maaş maksimum maaşdan böyükdür." : "Minimum qiymət maksimum qiymətdən böyükdür.";
  }
}
