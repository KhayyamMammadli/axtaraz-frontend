export const REGISTRATION_PLATES_CATEGORY = "60";

export type PlateNumber = { region: string; series: string; serial: string };
export type PlateSearchFilter = { region: string; firstLetter: string; secondLetter: string; serial: string };
export type PlateLayout = "long" | "short";
export const plateLayoutLabels: Record<PlateLayout, string> = { long: "Bir sıralı", short: "İki sıralı" };

export const plateParts = [
  { key: "region", label: "Region kodu", length: 3, validation: "[0-9]{2,3}", rejected: /\D/g },
  { key: "series", label: "Hərflər", length: 2, validation: "[A-Z]{2}", rejected: /[^A-Z]/g },
  { key: "serial", label: "Son 3 rəqəm", length: 3, validation: "[0-9]{3}", rejected: /\D/g },
] as const;

export const emptyPlate: PlateNumber = { region: "", series: "", serial: "" };
export const emptyPlateSearch: PlateSearchFilter = { region: "", firstLetter: "", secondLetter: "", serial: "" };

export function plateNumberText(plate: PlateNumber) {
  return `${plate.region}-${plate.series}-${plate.serial}`;
}

export function parsePastedPlate(text: string): PlateNumber | null {
  const compact = text.toUpperCase().trim().replace(/^AZ(?=[\s\d‐‑–—-])/, "").replace(/[\s‐‑–—-]/g, "");
  const match = compact.match(/^(\d{2,3})([A-Z]{2})(\d{3})$/);
  return match ? { region: match[1], series: match[2], serial: match[3] } : null;
}

export function plateMatches(plate: PlateNumber, filter: PlateSearchFilter) {
  return (filter.region.length < 2 ? plate.region.startsWith(filter.region) : plate.region === filter.region)
    && (!filter.firstLetter || plate.series[0] === filter.firstLetter)
    && (!filter.secondLetter || plate.series[1] === filter.secondLetter)
    && plate.serial.includes(filter.serial);
}

export function plateFromListing({ title, description }: { title: string; description?: string }) {
  const titled = parsePastedPlate(title);
  if (titled) return titled;
  const text = `${title}\n${description ?? ""}`.replace(/<[^>]+>/g, " ").toUpperCase();
  const candidates = new Map<string, PlateNumber>();
  for (const match of text.matchAll(/(?<![\p{L}\p{N}])(?:AZ[\t\p{Zs}]*)?(\d{2,3})[\t\p{Zs}‐‑–—-]*([A-Z]{2})[\t\p{Zs}‐‑–—-]*(\d{3})(?![\p{L}\p{N}])/gu)) {
    const plate = { region: match[1], series: match[2], serial: match[3] };
    candidates.set(plateNumberText(plate), plate);
  }
  return candidates.size === 1 ? candidates.values().next().value : undefined;
}

export function parsePlateSearch(get: (key: string) => string | undefined): PlateSearchFilter | undefined {
  const region = get("plate_region");
  const series = get("plate_series")?.toUpperCase();
  const secondLetter = get("plate_series_second")?.toUpperCase();
  const validSeries = series && /^[A-Z]{1,2}$/.test(series) ? series : "";
  const serial = get("plate_serial");
  const parsed: PlateSearchFilter = {
    region: region && /^\d{1,3}$/.test(region) ? region : "",
    firstLetter: validSeries[0] ?? "",
    secondLetter: validSeries[1] ?? (secondLetter && /^[A-Z]$/.test(secondLetter) ? secondLetter : ""),
    serial: serial && /^\d{1,3}$/.test(serial) ? serial : "",
  };
  return Object.values(parsed).some(Boolean) ? parsed : undefined;
}

export function writePlateSearch(params: URLSearchParams, plate = emptyPlateSearch) {
  params.delete("plate_pattern");
  const query = {
    plate_region: plate.region,
    plate_series: plate.firstLetter ? `${plate.firstLetter}${plate.secondLetter}` : "",
    plate_series_second: plate.firstLetter ? "" : plate.secondLetter,
    plate_serial: plate.serial,
  };
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
}
