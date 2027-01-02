import {
  AUDIO_PRODUCT_TYPES,
  AUDIO_VIDEO_CATEGORY,
  AUDIO_PRODUCT_TYPE_FIELD,
  audioProductType,
} from "@/features/search/audio-product-types";
import { declaredDelivery } from "@/features/search/listing-delivery";
import { publishedFacts, salaryLabel, type ExtraFacts } from "./listing-facts";
import { getListingFieldOptions } from "./edit-api";

export type ProductSpec = { label: string; value: string; fieldId?: number; optionIndex?: string };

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
  // These two flags have a common meaning across the listing forms.
  // They can be displayed even if the optional form catalogue is unavailable.
  const condition = values.get(8);
  if (condition && /^(1|true|0|false)$/i.test(condition)) {
    specs.push({ label: "Vəziyyət", value: /^(1|true)$/i.test(condition) ? "Yeni" : "İşlənmiş" });
    values.delete(8);
  }
  const delivery = declaredDelivery(values.get(9) ?? "");
  if (delivery !== undefined) {
    specs.push({ label: "Çatdırılma", value: delivery ? "Var" : "Yoxdur" });
    values.delete(9);
  }
  if (!values.size || !category) return specs;
  const inputs = await getListingFieldOptions(category, {
    revalidate: 3600,
    signal: AbortSignal.timeout(1800),
  }).catch(() => []);
  const structured: ExtraFacts = {};
  for (const input of inputs) {
    if (input.code === "call_schedule" || input.code === "contact_number") continue;
    const raw = values.get(input.id);
    if (!raw) continue;
    const label = input.title.trim();
    const choice = input.options.find(option => option.index === raw) ?? input.options.find(option => option.value === raw);
    let value = input.options.length ? choice?.value : raw;
    if (input.type === "checkbox" && /^(1|true|0|false)$/i.test(raw))
      value = /^(1|true)$/i.test(raw) ? "Bəli" : "Xeyr";
    if (input.type === "select" && !input.options.length && /^\d+$/.test(raw)) continue;
    if (!value) continue;
    if (input.code === "delivery_fee" || input.code === "warranty_months" || input.code === "model") {
      structured[input.code] = value;
      continue;
    }
    if (input.code === "condition") {
      if (["new", "Yeni", "Bəli"].includes(value)) structured.condition = "new";
      else if (["used", "İşlənmiş", "Xeyr"].includes(value)) structured.condition = "used";
      else specs.push({ label: "Vəziyyət", value });
      continue;
    }
    if (input.id === 154 && (raw === "free" || value === "Pulsuz")) value = "Ödənişsiz";
    if (input.code === "salary_period") value = salaryLabel(value) ?? value;
    if (label) specs.push({ label, value, fieldId: input.id, optionIndex: choice && !choice.disabled ? choice.index : undefined });
  }
  return publishedFacts(category, structured, specs);
}
