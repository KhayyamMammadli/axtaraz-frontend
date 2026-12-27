import { normalizeFilterNumber, type NumericFilterFormat } from "@/features/search/filter-number";
import { declaredDelivery } from "@/features/search/listing-delivery";
import type { ListingFieldOption } from "./edit-api";

// IDs from the product form. Size, storage and model can contain units or letters.
const integers = new Set([16, 20, 21, 24, 27, 28, 31, 32, 33, 36, 37, 73, 125]);
const areas = new Set([72, 77, 78, 83]);

export function numericAttribute(field: ListingFieldOption): NumericFilterFormat | undefined {
  if (field.type !== "field" || field.options.length) return;
  if (integers.has(field.id)) return "integer";
  if (areas.has(field.id)) return "decimal";
}

export function numericError(field: ListingFieldOption, raw: string) {
  const format = numericAttribute(field);
  if (!format || !raw.trim()) return;
  const normalized = normalizeFilterNumber(raw, format);
  if (!normalized) return field.title + (format === "integer" ? " üçün tam ədəd daxil edin." : " üçün düzgün rəqəm daxil edin.");
  const value = Number(normalized);
  if (areas.has(field.id) && value === 0) return "Sahə sıfırdan böyük olmalıdır.";
  if (field.min != null && value < field.min) return field.title + " üçün minimum dəyər " + field.min + " olmalıdır.";
  if (field.max != null && value > field.max) return field.title + " üçün maksimum dəyər " + field.max + " olmalıdır.";
}

export function binaryAttribute(field: ListingFieldOption) {
  if (field.type !== "checkbox") return;
  switch (field.id) {
    case 8: return { label: "Vəziyyət", yes: "Yeni", no: "İşlənmiş" };
    case 9: return { label: "Çatdırılma", yes: "Var", no: "Yoxdur" };
    case 144: return { label: "Distant iş", yes: "Bəli", no: "Xeyr" };
  }
}

// Explicit "no" and unanswered are different states in search.
export function binaryValue(field: Pick<ListingFieldOption, "id">, raw = "") {
  const flag = declaredDelivery(raw);
  if (flag !== undefined) return flag ? "1" : "0";
  const text = raw.trim().toLocaleLowerCase("az");
  if (field.id === 8 && text === "yeni") return "1";
  if (field.id === 8 && ["işlənmiş", "sürülmüş"].includes(text)) return "0";
  return "";
}
