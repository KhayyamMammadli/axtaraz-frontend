export const REGISTRATION_PLATES_CATEGORY = "60";

export type PlateNumber = { region: string; series: string; serial: string };
export const platePatternLabels = { repeat: "Eyni rəqəmlər", mirror: "Güzgü", sequence: "Ardıcıl" } as const;
type PlatePattern = keyof typeof platePatternLabels;
export type PlateSearchPattern = PlateNumber & { pattern?: PlatePattern };
export type PlateLayout = "long" | "short";
export const plateLayoutLabels: Record<PlateLayout, string> = { long: "Bir sıralı", short: "İki sıralı" };

export const plateParts = [
  { key: "region", label: "Region kodu", placeholder: "77", length: 3, validation: "[0-9]{2,3}", rejected: /\D/g, searchRejected: /\D/g },
  { key: "series", label: "Hərflər", placeholder: "LP", length: 2, validation: "[A-Z]{2}", rejected: /[^A-Z]/g, searchRejected: /[^A-Z?]/g },
  { key: "serial", label: "Son 3 rəqəm", placeholder: "7??", length: 3, validation: "[0-9]{3}", rejected: /\D/g, searchRejected: /[^0-9?]/g },
] as const;

export const emptyPlate: PlateNumber = { region: "", series: "", serial: "" };

export function plateNumberText(plate: PlateNumber) {
  return `${plate.region}-${plate.series}-${plate.serial}`;
}

export function parsePastedPlate(text: string, search: boolean): PlateNumber | null {
  const compact = text.toUpperCase().trim().replace(/^AZ(?=[\s\d‐‑–—-])/, "").replace(/[\s‐‑–—-]/g, "");
  const match = compact.match(search ? /^(\d{2,3})([A-Z?]{1,2})([0-9?]{0,3})$/ : /^(\d{2,3})([A-Z]{2})(\d{3})$/);
  return match ? { region: match[1], series: match[2], serial: match[3] } : null;
}

export function plateSearchKey(pattern?: PlateSearchPattern) {
  return pattern ? `${plateNumberText(pattern)}:${pattern.pattern ?? ""}` : "";
}

function matchesSerialPattern(serial: string, pattern?: PlatePattern) {
  if (!pattern) return true;
  if (!/^\d{3}$/.test(serial)) return false;
  const [first, middle, last] = [...serial].map(Number);
  if (pattern === "repeat") return first === middle && middle === last;
  if (pattern === "mirror") return first === last && first !== middle;
  return Math.abs(middle - first) === 1 && middle - first === last - middle;
}

export function plateMatches(plate: PlateNumber, pattern: PlateSearchPattern) {
  return (pattern.region.length < 2 ? plate.region.startsWith(pattern.region) : plate.region === pattern.region)
    && (["series", "serial"] as const).every(key => [...pattern[key]].every((character, index) =>
      index < plate[key].length && (character === "?" || character === plate[key][index])))
    && matchesSerialPattern(plate.serial, pattern.pattern);
}

export function plateFromListing({ title, description }: { title: string; description?: string }) {
  const titled = parsePastedPlate(title, false);
  if (titled) return titled;
  const text = `${title}\n${description ?? ""}`.replace(/<[^>]+>/g, " ").toUpperCase();
  const candidates = new Map<string, PlateNumber>();
  for (const match of text.matchAll(/(?<![\p{L}\p{N}])(?:AZ[\t\p{Zs}]*)?(\d{2,3})[\t\p{Zs}‐‑–—-]*([A-Z]{2})[\t\p{Zs}‐‑–—-]*(\d{3})(?![\p{L}\p{N}])/gu)) {
    const plate = { region: match[1], series: match[2], serial: match[3] };
    candidates.set(plateNumberText(plate), plate);
  }
  return candidates.size === 1 ? candidates.values().next().value : undefined;
}

export const plateSearchParams = { region: "plate_region", series: "plate_series", serial: "plate_serial", pattern: "plate_pattern" } as const;

export function parsePlateSearch(get: (key: string) => string | undefined): PlateSearchPattern | undefined {
  const region = get(plateSearchParams.region);
  const series = get(plateSearchParams.series)?.toUpperCase();
  const serial = get(plateSearchParams.serial);
  const pattern = get(plateSearchParams.pattern);
  const parsed: PlateSearchPattern = {
    region: region && /^\d{1,3}$/.test(region) ? region : "",
    series: series && /^[A-Z?]{1,2}$/.test(series) ? series : "",
    serial: serial && /^[0-9?]{1,3}$/.test(serial) ? serial : "",
  };
  if (pattern && Object.hasOwn(platePatternLabels, pattern)) parsed.pattern = pattern as PlatePattern;
  return parsed.region || parsed.series || parsed.serial || parsed.pattern ? parsed : undefined;
}

export function writePlateSearch(params: URLSearchParams, plate?: PlateSearchPattern) {
  for (const key of ["region", "series", "serial", "pattern"] as const) {
    const value = plate?.[key];
    if (value) params.set(plateSearchParams[key], value);
    else params.delete(plateSearchParams[key]);
  }
}
