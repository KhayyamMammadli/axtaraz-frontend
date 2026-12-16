import type { SearchFilters } from "./api";

export function numberMask({ registrationPlate: plate, mobileNumber: phone }: SearchFilters) {
  if (plate) return [plate.region || "––", (plate.firstLetter || "–") + (plate.secondLetter || "–"), plate.serial.padEnd(3, "–")].join(" ");
  if (!phone) return "";
  const code = phone.prefix ? phone.prefix.split("|").map(value => "0" + value).join(" / ") : "0––";
  const value = phone.digits.padEnd(7, "–").replaceAll("?", "–");
  return [code, value.slice(0, 3), value.slice(3, 5), value.slice(5)].join(" ");
}

export function filterSummary({ categoryId, attrs }: SearchFilters) {
  if (!attrs) return "";
  if (categoryId === "57") return [
    attrs[15]?.length && "Yanacaq növü (" + attrs[15].length + ")",
    attrs[17]?.length && "Sürətlər qutusu (" + attrs[17].length + ")",
  ].filter(Boolean).join(" · ");
  if (categoryId !== "79" && categoryId !== "80") return "";
  const operations = attrs[69] ?? attrs[76];
  const intent = attrs.property_intent;
  if (!operations?.length || intent?.length !== 1) return "";
  const kinds = operations.map(value => ["3724", "3870"].includes(value) ? "kirayə" : "satış").join(" və ya ");
  const property = categoryId === "79" ? "mənzil" : "həyət evi";
  return kinds.charAt(0).toLocaleUpperCase("az") + kinds.slice(1) + " üçün " + property + (intent[0] === "wanted" ? " axtaranlar" : " təklif edənlər");
}
