import type { Listing } from "@/features/listings/data";
import { propertyTerritories } from "./property-geography-data";

export const PROPERTY_DISTRICT_FIELD = "property_district";
export const PROPERTY_SETTLEMENT_FIELD = "property_settlement";
export const propertyLocationFields = [74, 79] as const;

function normalizePlace(text: string) {
  return text.replace(/<[^>]+>|&nbsp;|&#160;/gi, " ").toLocaleLowerCase("az")
    .normalize("NFKD").replace(/\p{M}/gu, "").replace(/ə/g, "e").replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function placePattern(name: string, suffix: string) {
  return new RegExp(`(?:^| )${normalizePlace(name)}${suffix}(?= |$)`);
}

const nearbyFeature = String.raw`(?! (?:metro|stansiya|kuce|prospekt|park|kompleks|merkez)\w*)`;
const locationEnding = "(?:da|de|nda|nde|daki|deki)?(?= |$)" + nearbyFeature;
const districtMarker = String.raw` (?:r|rayon\w*|seheri|seherinde)`;
const districtPlaceNames = new Set(propertyTerritories.map(([, label]) => normalizePlace(label.replace(/ (?:rayonu|şəhəri)$/, ""))));
const districts = propertyTerritories.map(([code, label, city, names]) => {
  const id = `d${code}`;
  const name = label.replace(/ (?:rayonu|şəhəri)$/, "");
  return {
    id, label, name, city,
    explicit: placePattern(name, districtMarker),
    pattern: placePattern(name, locationEnding),
    settlements: names.map(name => ({
      id: `${id}-${normalizePlace(name).replaceAll(" ", "-")}`, name, districtId: id, city,
      pattern: placePattern(name, districtPlaceNames.has(normalizePlace(name))
        ? String.raw` (?:q|qesebe\w*|kend\w*)` : locationEnding),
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

function unambiguous<T extends { city: string | null }>(matches: T[], city: string) {
  if (matches.length <= 1) return matches[0];
  const sameCity = matches.filter(match => match.city && normalizePlace(match.city) === city);
  return sameCity.length === 1 ? sameCity[0] : undefined;
}

export function propertyGeography(item: Listing): { district?: string; settlement?: string } {
  const city = normalizePlace(item.location);
  const knownCity = city && city !== "baki"
    ? unambiguous(districts.filter(district => district.city && normalizePlace(district.city) === city), city)
    : undefined;
  const sources = [item.address, ...propertyLocationFields.map(id => item.formFieldValues?.[id]), item.title, item.description];
  let inferredDistrict: string | undefined;
  for (const value of sources) {
    if (typeof value !== "string" || !value.trim()) continue;
    const text = normalizePlace(value);
    const markedDistricts = districts.filter(district => district.explicit.test(text));
    const explicit = unambiguous(markedDistricts, city);
    if (markedDistricts.length && !explicit) continue;
    if (inferredDistrict && explicit && explicit.id !== inferredDistrict) continue;
    const scope = explicit?.id ?? inferredDistrict;
    const nearby = settlements.filter(place => (!scope || place.districtId === scope) && place.pattern.test(text));
    const settlement = unambiguous(nearby, city);
    if (settlement) return { district: settlement.districtId, settlement: settlement.id };
    if (!inferredDistrict) {
      const mentioned = districts.filter(district => district.pattern.test(text));
      inferredDistrict = explicit?.id ?? unambiguous(mentioned, city)?.id;
    }
  }
  return { district: inferredDistrict ?? (knownCity || undefined)?.id };
}
