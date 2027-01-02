import { numericError } from "./editor-attributes";
import { interval, overlappingDays, type Schedule } from "@/features/ownerships/business-schedule";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { APARTMENTS_CATEGORY } from "@/features/search/property-filter-fields";
import { propertyDocuments, type PropertyRecord } from "@/features/search/property-record";
import { isJobCategory } from "@/features/search/price-range";
import { normalizeFilterNumber } from "@/features/search/filter-number";
import { formatPrice } from "./listing-price";
import { amount, salaryLabel, type ExtraFacts } from "./listing-facts";
import type { ListingFieldOption } from "./edit-api";

type FieldKey = "floor" | "building_floors" | "deed" | "document_type" | "salary_period" | "call_schedule" | "contact_number" | "model" | "condition" | "warranty_months" | "delivery_fee";

const knownFields: Record<string, FieldKey> = {
  "mertebe": "floor", "menzilin mertebesi": "floor", "binanin mertebe sayi": "building_floors",
  "sened novu": "document_type", "senedin novu": "document_type", "cixaris": "deed",
};

// Only IDs provided by the category form may be submitted. Never manufacture a field ID.
export function editorKey(category: string, field: Pick<ListingFieldOption, "title" | "code">): FieldKey | undefined {
  const title = normalizeCatalogText(field.title.trim());
  if (field.code === "call_schedule" || field.code === "contact_number") return field.code;
  if (isJobCategory(category) && (field.code === "salary_period" || ["maas dovru", "emekhaqqi dovru", "emek haqqi dovru"].includes(title))) return "salary_period";
  if (field.code === "model" || field.code === "condition" || field.code === "warranty_months" || field.code === "delivery_fee") return field.code;
  if (category !== APARTMENTS_CATEGORY) return;
  if (field.code === "floor" || field.code === "building_floors" || field.code === "deed" || field.code === "document_type") return field.code;
  return Object.hasOwn(knownFields, title) ? knownFields[title] : undefined;
}

export function editorSelectedIndex(category: string, field: ListingFieldOption, raw: string) {
  if (field.code === "attr_delivery_fee" && ["Ödənişsiz", "Pulsuz"].includes(raw) && field.options.some(o => o.index === "free")) return "free";
  const exact = field.options.find(item => item.index === raw) ?? field.options.find(item => item.value === raw);
  if (exact) return exact.index;
  const period = editorKey(category, field) === "salary_period" && salaryLabel(raw);
  return period ? field.options.find(item => salaryLabel(item.value) === period)?.index ?? "" : "";
}

// Both mutation proxies still require a number and cannot persist an empty negotiated salary.
// A newly published checkbox must not submit a contradictory price with a stale draft flag.
export function supportedEditorFields(category: string, options: ListingFieldOption[]) {
  if (["31", "46", "48", "51", "54"].includes(category)) {
    return options.filter(field => field.required || (field.id !== 8 && field.id !== 9));
  }
  return isJobCategory(category) ? options.filter(option => option.code !== "salary_negotiable") : options;
}

export function previewPrice(price: string) {
  const amount = normalizeFilterNumber(price, "decimal");
  return amount === undefined ? "—" : formatPrice(amount);
}

export function salaryPreview(price: string, period: string | undefined, negotiated: boolean) {
  const text = price.trim() ? previewPrice(price) : negotiated ? "Razılaşma yolu ilə" : "—";
  return period ? text + " · " + period : text;
}

export function editorDefaults(category: string, options: ListingFieldOption[], home?: PropertyRecord, salary?: unknown, product?: ExtraFacts, schedule?: string) {
  const values: Record<number, string> = {};
  for (const option of options) {
    const key = editorKey(category, option);
    const choice = key === "floor" ? home?.floor : key === "building_floors" ? home?.buildingFloors :
      key === "deed" && home?.deed ? (home.deed === "yes" ? "Var" : "Yoxdur") :
      key === "document_type" && home?.documentType ? propertyDocuments[home.documentType] :
      key === "salary_period" ? salaryLabel(salary) :
      key === "call_schedule" ? schedule :
      key === "condition" && product?.condition === "new" ? "Yeni" :
      key === "condition" && product?.condition === "used" ? "İşlənmiş" :
      key === "model" || key === "warranty_months" || key === "delivery_fee" ? product?.[key] : undefined;
    if (choice == null || choice === "") continue;
    const index = option.options.find(item => item.value === String(choice) ||
      (key === "salary_period" && salaryLabel(item.value) === choice) ||
      (key === "condition" && item.value === product?.condition))?.index;
    if (index !== undefined) {
      values[option.id] = index;
      continue;
    }
    if (option.options.length) continue;
    if (key === "condition" && option.type === "checkbox") {
      values[option.id] = choice === "Yeni" ? "1" : "0";
      continue;
    }
    values[option.id] = key === "deed" && option.type === "checkbox" ? (home?.deed === "yes" ? "1" : "0") : String(choice);
  }
  return values;
}

export function scheduleValue(value: string): Schedule | undefined {
  if (!value) return { timezone: "Asia/Baku", days: {} };
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || typeof parsed.days !== "object" || !parsed.days ||
        Array.isArray(parsed.days) || !Object.entries(parsed.days).every(([day, times]) =>
          /^[1-7]$/.test(day) && Array.isArray(times) && times.every(time => typeof time === "string"))) return;
    if (parsed.timezone !== undefined) {
      if (typeof parsed.timezone !== "string") return;
      new Intl.DateTimeFormat("az", { timeZone: parsed.timezone });
    }
    if (parsed.exceptions !== undefined && (!parsed.exceptions || typeof parsed.exceptions !== "object" ||
        Array.isArray(parsed.exceptions) || !Object.entries(parsed.exceptions).every(([date, times]) =>
          /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().slice(0, 10) === date &&
          Array.isArray(times) && times.every(time => typeof time === "string" && interval(time))))) return;
    return parsed;
  } catch { return; }
}

export function callSchedule(value: unknown): Schedule | undefined {
  if (!value) return;
  const schedule = scheduleValue(typeof value === "string" ? value : JSON.stringify(value));
  if (!schedule || !Object.keys(schedule.days ?? {}).length && !Object.keys(schedule.exceptions ?? {}).length) return;
  if (Object.values(schedule.days ?? {}).some(rows => rows.some(time => !interval(time)))) return;
  return schedule;
}

export function editorProblem(category: string, options: ListingFieldOption[], values: Record<number, string>) {
  const selected = new Map<FieldKey, string>();
  for (const option of options) {
    const key = editorKey(category, option);
    const error = numericError(option, values[option.id] ?? "");
    if (error) return error;
    if (!key) continue;
    const value = values[option.id]?.trim();
    if (value) selected.set(key, option.options.find(item => item.index === value)?.value ?? value);
  }
  const floor = selected.get("floor");
  const height = selected.get("building_floors");
  if ([floor, height].some(text => text && !/^[1-9]\d{0,2}$/.test(text))) return "Mərtəbəni 1–999 arasında tam ədədlə yazın.";
  if (floor && height && Number(floor) > Number(height)) return "Mənzilin mərtəbəsi binanın mərtəbə sayından çox ola bilməz.";
  const status = normalizeCatalogText(selected.get("deed") ?? "");
  const document = normalizeCatalogText(selected.get("document_type") ?? "");
  if (["yoxdur", "yox", "0", "no", "false"].includes(status) && ["cixaris", "cixaris var", "kupca", "deed"].includes(document)) {
    return "Çıxarış statusunu və sənəd növünü yoxlayın.";
  }
  const fee = selected.get("delivery_fee");
  if (fee && amount(fee.replace(",", ".")) === undefined) return "Çatdırılma haqqını manatla yazın. Ödənişsizdirsə, 0 daxil edin.";
  const months = selected.get("warranty_months");
  if (months && (!/^\d+$/.test(months) || !Number.isSafeInteger(Number(months)))) return "Zəmanət müddətini tam aylarla yazın. Zəmanət yoxdursa, 0 daxil edin.";
  const schedule = selected.get("call_schedule");
  if (schedule) {
    const parsed = scheduleValue(schedule);
    if (!parsed || Object.values(parsed.days ?? {}).some(rows => rows.some(value => !interval(value)))) {
      return "Zəng saatlarının başlanğıc və bitmə vaxtını yoxlayın.";
    }
    if (overlappingDays([1, 2, 3, 4, 5, 6, 7], parsed).size) return "Zəng saatları bir-birini örtməməlidir.";
  }
}
