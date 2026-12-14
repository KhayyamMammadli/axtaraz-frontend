export type NumericFilterFormat = "integer" | "decimal";

export function isNumericFilterDraft(value: string, format: NumericFilterFormat) {
  return format === "integer" ? /^\d*$/.test(value) : /^(?:\d+(?:[.,]\d*)?)?$/.test(value);
}

export function normalizeFilterNumber(value: string | undefined, format: NumericFilterFormat) {
  const text = value?.trim() ?? "";
  if (!text || !isNumericFilterDraft(text, format) || /[.,]$/.test(text)) return undefined;
  const normalized = text.replace(",", ".");
  const amount = Number(normalized);
  return (format === "integer" ? Number.isSafeInteger(amount) : Number.isFinite(amount)) ? normalized : undefined;
}
