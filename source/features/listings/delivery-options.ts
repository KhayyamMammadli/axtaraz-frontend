import type { ListingFieldOption } from "./edit-api";
import { binaryValue } from "./editor-attributes";

export type DeliveryChoice = { city: boolean; regions: boolean; fee?: "free" | "paid"; amount?: string };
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
const suffix = /\nÇatdırılma: (Şəhərdaxili və bölgələrə|Şəhərdaxili|Bölgələrə)(?: · (Ödənişli|Ödənişsiz)(?: \((\d{1,7}(?:,\d{1,2})?) ₼\))?)?$/u;
export function deliveryLine(text: unknown) {
  return typeof text === "string" ? text.match(suffix)?.[0] ?? "" : "";
}

// Keep the option index for search. The optional price travels with the existing delivery line.
export function deliveryAmount(raw?: string) {
  if (!raw || !/^\d{1,7}(?:[.,]\d{1,2})?$/.test(raw)) return;
  const amount = Number(raw.replace(",", "."));
  if (amount > 0) return amount.toFixed(Number.isInteger(amount) ? 0 : 2).replace(".", ",");
}

export function writeDelivery(schema: Schema, choice: DeliveryChoice) {
  const answers: Record<number, string> = {};
  const area = areaLabel(choice);
  const fee = area && choice.fee;
  if (schema.toggle) answers[schema.toggle] = area ? "1" : "0";
  if (schema.method) answers[schema.method] = choice.regions ? "regions" : "";
  if (schema.fee) answers[schema.fee] = fee || "";
  const amount = fee === "paid" && deliveryAmount(choice.amount);
  const details = amount ? " · Ödənişli (" + amount + " ₼)" : fee && !schema.fee ? " · " + feeLabels[fee] : "";
  const note = area && (choice.city || !schema.method || details) ? "\nÇatdırılma: " + area + details : "";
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
  if (choice.fee === "paid" && match?.[2] === "Ödənişli" && match[3]) choice.amount = match[3];
  const legacy = !areaLabel(choice) && (flag === "1" || !!choice.fee ? "Var" :
    method === "pickup" || method === "Ünvandan götürmə" ? "Alıcı götürür" : "");
  return { choice, legacy: legacy || "" };
}

// The buyer and seller preview share the same fee row. Leave the searchable source text intact.
export function deliveryDetails(description = "", specs: { label: string; value: string }[] = []) {
  const body = description.replace(/\nMövzu: [^\n]+$/u, "");
  const match = body.match(suffix);
  const fee = specs.find(item => item.label === "Çatdırılma haqqı")?.value;
  const amount = match?.[2] === feeLabels.paid && deliveryAmount(match[3]);
  if (!match || (match[3] && !amount) || (fee && match[2] && fee !== match[2]) || specs.some(item =>
    (item.label === "Çatdırılma" && item.value === "Yoxdur") ||
    (item.label === "Təhvil üsulu" && item.value === "Ünvandan götürmə")
  )) return { description, specs };
  const rows = specs.filter(row => row.label !== "Çatdırılma haqqı");
  function set(label: string, value: string) {
    const index = rows.findIndex(row => row.label === label);
    if (index === -1) rows.push({ label, value });
    else rows[index] = { label, value };
  }
  set("Çatdırılma", amount ? amount + " ₼" : fee || match[2] || "Var");
  set("Təhvil üsulu", match[1]);
  return { description: body.slice(0, -match[0].length) + description.slice(body.length), specs: rows };
}
