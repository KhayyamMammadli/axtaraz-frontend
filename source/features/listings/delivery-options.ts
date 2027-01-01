import type { ListingFieldOption } from "./edit-api";
import { binaryValue } from "./editor-attributes";

export type DeliveryChoice = { city: boolean; regions: boolean; fee?: "free" | "paid" };
export const feeLabels = { paid: "Ödənişli", free: "Ödənişsiz" };

export function areaLabel({ city, regions }: DeliveryChoice) {
  return city ? (regions ? "Şəhərdaxili və bölgələrə" : "Şəhərdaxili") : regions ? "Bölgələrə" : "";
}

// Preserve unsupported/custom form fields rather than folding them into the picker.
export function deliverySchema(fields: ListingFieldOption[]) {
  const toggle = fields.find(f => (f.id === 9 && f.type === "checkbox") || f.code === "attr_srv_delivery");
  const method = fields.find(f => f.id === 155);
  const fee = fields.find(f => f.id === 154);
  if (!toggle && !method) return;
  if (fields.some(f => f.required || (f !== toggle && f !== method && f !== fee))) return;
  const supported = (field: ListingFieldOption, keys: string[]) =>
    field.options.length === keys.length && keys.every(k => field.options.some(o => !o.disabled && o.index === k));
  if ((method && !supported(method, ["pickup", "regions"])) || (fee && !supported(fee, ["paid", "free"])) ||
    (toggle && toggle.id !== 9 && !supported(toggle, ["0", "1"]))) return;
  return { toggle: toggle?.id, method: method?.id, fee: fee?.id };
}
type Schema = NonNullable<ReturnType<typeof deliverySchema>>;

// Where the API lacks a field, use a human-readable line like the existing topic suffix.
// Never post a made-up option index or use "pickup" to mean city delivery.
const suffix = /\nÇatdırılma: (Şəhərdaxili və bölgələrə|Şəhərdaxili|Bölgələrə)(?: · (Ödənişli|Ödənişsiz))?$/u;
export function deliveryLine(text: unknown) {
  return typeof text === "string" ? text.match(suffix)?.[0] ?? "" : "";
}

export function writeDelivery(schema: Schema, choice: DeliveryChoice) {
  const answers: Record<number, string> = {};
  const area = areaLabel(choice);
  const fee = area && choice.fee;
  if (schema.toggle) answers[schema.toggle] = area ? "1" : "0";
  if (schema.method) answers[schema.method] = choice.regions ? "regions" : "";
  if (schema.fee) answers[schema.fee] = fee || "";
  const note = area && (choice.city || !schema.method || (fee && !schema.fee))
    ? "\nÇatdırılma: " + area + (fee && !schema.fee ? " · " + feeLabels[fee] : "") : "";
  return { answers, note };
}

export function readDelivery(schema: Schema, fields: Record<number, string>, note = "") {
  const flag = schema.toggle && binaryValue({ id: 9 }, fields[schema.toggle]);
  const match = note.match(suffix);
  const method = schema.method && fields[schema.method];
  const fee = (schema.fee && fields[schema.fee]) || match?.[2];
  const choice: DeliveryChoice = {
    city: flag !== "0" && !!match?.[1]?.startsWith("Şəhərdaxili"),
    regions: flag !== "0" && (method === "regions" || method === "Bölgələrə çatdırılma" ||
      !!match?.[1]?.toLowerCase().includes("bölgələrə")),
    fee: flag === "0" ? undefined : fee === "paid" || fee === "Ödənişli" ? "paid" :
      fee === "free" || fee === "Pulsuz" || fee === "Ödənişsiz" ? "free" : undefined,
  };
  const legacy = !areaLabel(choice) && (flag === "1" || !!choice.fee ? "Var" :
    method === "pickup" || method === "Ünvandan götürmə" ? "Alıcı götürür" : "");
  return { choice, legacy: legacy || "" };
}
