// Some browsers accept az-AZ but fall back to English separators. Match the
// published listing on every device, including when rendering a draft.
const formatter = new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2, useGrouping: true });

export function formatPrice(value: number | string) {
  if (typeof value === "string" && !value.trim()) return "";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  const price = formatter.formatToParts(amount).map(part => {
    if (part.type === "group") return ".";
    if (part.type === "decimal") return ",";
    return part.value;
  }).join("");
  return price + " ₼";
}
