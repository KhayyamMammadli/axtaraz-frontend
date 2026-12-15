import {
  AUDIO_PRODUCT_TYPES,
  AUDIO_VIDEO_CATEGORY,
  AUDIO_PRODUCT_TYPE_FIELD,
  audioProductType,
} from "@/features/search/audio-product-types";
import { getListingFieldOptions } from "./edit-api";

export type ProductSpec = { label: string; value: string };

/** Resolve only public form values the seller actually supplied. Never expose option IDs as labels. */
export async function productSpecs(category: string, title: string, fields: unknown): Promise<ProductSpec[]> {
  const values = new Map<number, string>();
  for (const field of Array.isArray(fields) ? fields : []) {
    const id = Number(field?.field_id);
    if (!Number.isSafeInteger(id) || id <= 0 || !["string", "number", "boolean"].includes(typeof field.value))
      continue;
    const text = String(field.value).trim();
    if (text) values.set(id, text);
  }
  const specs: ProductSpec[] = [];
  if (category === AUDIO_VIDEO_CATEGORY) {
    const type = audioProductType(title, values.get(AUDIO_PRODUCT_TYPE_FIELD));
    if (type) {
      specs.push({ label: "Məhsul növü", value: AUDIO_PRODUCT_TYPES[type] });
      values.delete(AUDIO_PRODUCT_TYPE_FIELD);
    }
  }
  if (!values.size || !category) return specs;
  const inputs = await getListingFieldOptions(category, {
    revalidate: 3600,
    signal: AbortSignal.timeout(1800),
  }).catch(() => []);
  for (const input of inputs) {
    const raw = values.get(input.id);
    if (!raw) continue;
    const label = input.title.trim();
    let value = input.options.length
      ? input.options.find((option) => option.index === raw || option.value === raw)?.value
      : raw;
    if (input.id === 8 && /^(1|true|0|false)$/i.test(raw)) {
      specs.push({ label: "Vəziyyət", value: /^(1|true)$/i.test(raw) ? "Yeni" : "İşlənmiş" });
      continue;
    }
    if (input.type === "checkbox" && /^(1|true|0|false)$/i.test(raw))
      value = /^(1|true)$/i.test(raw) ? "Bəli" : "Xeyr";
    if (label && value) specs.push({ label, value });
  }
  return specs;
}
