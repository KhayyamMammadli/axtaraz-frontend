import { AD_TYPES } from "@/features/listings/ad-types";
import type { Listing } from "@/features/listings/data";
import { bakuLandmarks, propertyNeighborhoods, propertyTerritories } from "./property-geography-data";

export const PROPERTY_DISTRICT_FIELD = "property_district";
export const PROPERTY_SETTLEMENT_FIELD = "property_settlement";
export const PROPERTY_LANDMARK_FIELD = "property_landmark";
export const BAKU = "Bakı";
export const propertyLocationFields = [74, 79] as const;

function normalizePlace(text: string) {
  return text.replace(/<[^>]+>|&nbsp;|&#160;/gi, " ").toLocaleLowerCase("az")
    .normalize("NFKD").replace(/\p{M}/gu, "").replace(/ə/g, "e").replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function placePattern(name: string, suffix: string) {
  return new RegExp(`(?:^| )${normalizePlace(name)}${suffix}(?= |$)`);
}

const nearbyFeature = String.raw`(?! (?:m(?= |$)|(?:metro|stansiya|kuce|prospekt|park|kompleks|merkez)\w*))`;
const locationEnding = "(?:da|de|nda|nde|daki|deki)?(?= |$)" + nearbyFeature;
const districtMarker = String.raw` (?:r|rayon\w*|seheri|seherinde)`;
const districtPlaceNames = new Set(propertyTerritories.map(([, label]) => normalizePlace(label.replace(/ (?:rayonu|şəhəri)$/, ""))));
const ambiguousSettlementNames = ["28 May", "Əhmədli", "Həzi Aslanov", "Sahil", "Xocəsən"].map(normalizePlace);
const placeId = (name: string) => normalizePlace(name).replaceAll(" ", "-");
const settlementAliases: Readonly<Record<string, string>> = { "d002-sengecal": "d002-sanqacal" };
const districts = propertyTerritories.map(([code, label, city, names]) => {
  const id = `d${code}`;
  const name = label.replace(/ (?:rayonu|şəhəri)$/, "");
  return {
    id, label, name, city,
    explicit: placePattern(name, districtMarker),
    exact: new RegExp(`^${normalizePlace(name)}(?:${districtMarker})?$`),
    pattern: placePattern(name, locationEnding),
    settlements: [...names, ...(propertyNeighborhoods[code] ?? [])].map(name => ({
      id: settlementAliases[`${id}-${placeId(name)}`] ?? `${id}-${placeId(name)}`, name, districtId: id, city,
      pattern: placePattern(name, (districtPlaceNames.has(normalizePlace(name)) || ambiguousSettlementNames.includes(normalizePlace(name)))
        ? String.raw` (?:q|qesebe\w*|kend\w*|erazisi)` : locationEnding),
      alternate: name === "Səngəçal" ? placePattern("Sanqaçal", locationEnding) : undefined,
    })),
  };
});
const settlements = districts.flatMap(district => district.settlements);
const districtNames = new Map<string, number>();
const settlementNames = new Map<string, number>();
for (const district of districts) districtNames.set(district.name, (districtNames.get(district.name) ?? 0) + 1);
for (const settlement of settlements) settlementNames.set(settlement.name, (settlementNames.get(settlement.name) ?? 0) + 1);

const alphabetically = ([, a]: readonly [string, string], [, b]: readonly [string, string]) => a.localeCompare(b, "az");
export const propertyDistrictLabels = Object.fromEntries(districts.map(district => [
  district.id,
  districtNames.get(district.name)! > 1 && district.city !== district.name ? `${district.label}, ${district.city}` : district.label,
] as const).sort(alphabetically));
export const propertySettlementLabels = Object.fromEntries(settlements.map(settlement => [
  settlement.id,
  settlementNames.get(settlement.name)! > 1 ? `${settlement.name}, ${propertyDistrictLabels[settlement.districtId]}` : settlement.name,
] as const).sort(alphabetically));
export const propertySettlementDistricts = Object.fromEntries(settlements.map(({ id, districtId }) => [id, [districtId]]));
export const propertyDistrictRegions = Object.fromEntries(districts.map(({ id, city }) => [id, city]));
export const propertySettlementRegions = Object.fromEntries(settlements.map(({ id, city }) => [id, city]));
export const propertyRegions = [...new Set(districts.map(({ city }) => city))];
const regionAliases = new Map(settlements.map(({ name, city }) => [normalizePlace(name), city]));
const regionLabels = new Map(propertyRegions.map(region => [normalizePlace(region), region]));
const landmarkEntries = bakuLandmarks.map(([name, ...aliases]) => ({
  id: placeId(name), label: name, patterns: [name, ...aliases].map(label => placePattern(label, "(?:i|in|nin|inda|inde|da|de)?")),
}));
export const propertyLandmarkLabels = Object.fromEntries(landmarkEntries.map(({ id, label }) => [id, label] as const).sort(alphabetically));
const landmarkPatterns = new Map(landmarkEntries.map(({ id, patterns }) => [id, patterns]));

export function canonicalPropertyRegion(location: string): string {
  const normalized = normalizePlace(location);
  return regionLabels.get(normalized) ?? regionAliases.get(normalized) ?? location;
}

export function matchesPropertyLandmark(item: Listing, ids: string[]) {
  const sources = propertyLocationSources(item).map(normalizePlace);
  return ids.some(id => landmarkPatterns.get(id)?.some(pattern => sources.some(source => pattern.test(source))));
}

function propertyLocationSources(item: Listing) {
  return [item.address, ...propertyLocationFields.map(id => item.formFieldValues?.[id]), item.title, item.description]
    .filter((value): value is string => typeof value === "string" && Boolean(value.trim()));
}

export function propertyRegion(item: Listing) {
  const region = canonicalPropertyRegion(item.location);
  if (region && region !== BAKU) return region;
  const district = propertyGeography(item).district;
  return (district && propertyDistrictRegions[district]) || region;
}

function unambiguous<T extends { city: string | null }>(matches: T[], city: string) {
  if (matches.length <= 1) return matches[0];
  const sameCity = matches.filter(match => match.city && normalizePlace(match.city) === city);
  return sameCity.length === 1 ? sameCity[0] : undefined;
}

export function matchesWantedDistrictAlternative(item: Listing, ids: string[]) {
  if (item.adType !== AD_TYPES.WANTED) return false;
  const city = normalizePlace(canonicalPropertyRegion(item.location));
  const scopedDistricts = city ? districts.filter(district => district.city && normalizePlace(district.city) === city) : districts;
  const source = `${item.title}\n${item.description ?? ""}`.replace(/\br\./gi, "r");
  for (const clause of source.split(/[.;!?\n]/)) {
    const fragments = clause.split(/(,|\s+(?:v[əe]\s+ya|yaxud)\s+)/iu);
    if (fragments.every((fragment, index) => index % 2 === 0 || fragment === ",")) continue;
    if (/\b(?:olmasin|istemirem|istemirik|uygun deyil)\b/.test(normalizePlace(clause))) continue;
    let group: string[] = [];
    let disjunction = false;
    for (let index = 0; index < fragments.length; index += 2) {
      const text = normalizePlace(fragments[index]).replace(/^(?:rayonlar?|yerlesme) /, "");
      const district = unambiguous(scopedDistricts.filter(candidate => candidate.exact.test(text)), city);
      if (!district) {
        if (disjunction && group.some(id => ids.includes(id))) return true;
        group = [];
        disjunction = false;
        continue;
      }
      if (group.length && fragments[index - 1] !== ",") disjunction = true;
      group.push(district.id);
    }
    if (disjunction && group.some(id => ids.includes(id))) return true;
  }
  return false;
}

export function propertyGeography(item: Listing): { district?: string; settlement?: string } {
  const canonicalRegion = canonicalPropertyRegion(item.location);
  const city = normalizePlace(canonicalRegion);
  const knownCity = city && city !== "baki"
    ? unambiguous(districts.filter(district => district.city && normalizePlace(district.city) === city), city)
    : undefined;
  const structuredSettlement = canonicalRegion !== item.location
    ? unambiguous(settlements.filter(place => normalizePlace(place.name) === normalizePlace(item.location)), city)
    : undefined;
  // For an Abşeron address posted through Xırdalan, prefer the explicit
  // settlement selected in the form over the city fallback. Ignore free prose.
  if (structuredSettlement && item.location === "Xırdalan") {
    const names = [...propertyLocationFields.map(id => item.formFieldValues?.[id]), item.address]
      .map(value => String(value ?? "").split(" · ")[0].match(/^(.+) (?:q\.|ərazisi)$/)?.[1]);
    const selected = settlements.find(place => place.city === canonicalRegion && names.includes(place.name));
    if (selected) return { district: selected.districtId, settlement: selected.id };
  }
  if (structuredSettlement) return { district: structuredSettlement.districtId, settlement: structuredSettlement.id };
  let inferredDistrict: string | undefined;
  for (const value of propertyLocationSources(item)) {
    const text = normalizePlace(value);
    const markedDistricts = districts.filter(district => district.explicit.test(text));
    const explicit = unambiguous(markedDistricts, city);
    if (markedDistricts.length && !explicit) continue;
    if (inferredDistrict && explicit && explicit.id !== inferredDistrict) continue;
    const scope = explicit?.id ?? inferredDistrict;
    const nearby = settlements.filter(place => (!scope || place.districtId === scope) && (place.pattern.test(text) || place.alternate?.test(text)));
    const specific = nearby.filter(place => !nearby.some(other =>
      other.name.length > place.name.length && ` ${normalizePlace(other.name)} `.includes(` ${normalizePlace(place.name)} `)));
    const settlement = unambiguous(specific, city);
    if (settlement) return { district: settlement.districtId, settlement: settlement.id };
    if (!inferredDistrict) {
      const mentioned = districts.filter(district => district.pattern.test(text));
      inferredDistrict = explicit?.id ?? unambiguous(mentioned, city)?.id;
    }
  }
  return { district: inferredDistrict ?? (knownCity || undefined)?.id };
}
