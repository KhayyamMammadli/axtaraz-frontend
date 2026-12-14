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

export function priceRangeError({ min, max }: { min: string; max: string }) {
  const from = normalizeSearchPrice(min);
  const to = normalizeSearchPrice(max);
  if ((min.trim() && !from) || (max.trim() && !to)) return "Qiyməti rəqəmlə yazın.";
  if (from !== undefined && to !== undefined && Number(from) > Number(to)) {
    return "Minimum qiymət maksimum qiymətdən böyükdür.";
  }
}
