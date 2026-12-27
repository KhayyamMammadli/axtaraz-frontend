export type WheelSize = {
  value: string;
  label: string;
  diameter: string;
  tyre?: { width: string; profile: string };
};

// A seller may know only part of a tyre size. Keep incomplete entries separate
// from each complete size so the matcher cannot mix values from different tyres.
export type WheelMeasurement = {
  value?: string;
  diameter?: string;
  tyre?: { width?: string; profile?: string };
};

const tyrePattern = /(?<![\p{L}\p{N}])(\d{3})(?:\s*[/.-]\s*|\s+)(\d{2})(?:\s*[/.-]?\s*[z]?[rр]\s*|\s*\/\s*)(\d{2}(?:[.,]5)?)(?:c)?(?![\p{L}\p{N}]|[.,]\d)/giu;
const rimWidthFirst = /(?<![\d.,])(\d{1,2}(?:[.,]\d{1,2})?)\s*j{1,2}\s*[x×х]\s*(\d{2}(?:[.,]5)?)(?!\d|[.,]\d)/giu;
const rimDiameterFirst = /(?<![\d.,])(\d{2}(?:[.,]5)?)\s*[x×х]\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*j{1,2}\b/giu;
const radialDiameter = /(?<![\p{L}\p{N}])(?:z?[rр])\s*(\d{2}(?:[.,]5)?)(?:c)?(?![\p{L}\p{N}]|[.,]\d)/giu;
const boltPattern = /(?<![\p{L}\p{N}.,])(1[012]|[3-9])\s*[x×х]\s*(\d{2,3}(?:[.,]\d{1,2})?)(?![\p{L}\p{N}]|[.,]\d)/giu;

function decimal(value: string) {
  return Number(value.replace(",", "."));
}

function validDiameter(value: number) {
  return value >= 10 && value <= 30 && Number.isInteger(value * 2);
}

function validTyreWidth(width: number) {
  return Number.isInteger(width) && width >= 105 && width <= 405;
}

function validTyreProfile(profile: number) {
  return Number.isInteger(profile) && profile >= 20 && profile <= 95;
}

function tyreSize(width: number, profile: number, diameter: number): WheelSize | undefined {
  if (!validTyreWidth(width) || !validTyreProfile(profile) || !validDiameter(diameter)) return undefined;
  return {
    value: `${width}-${profile}-r${diameter}`,
    label: `${width}/${profile} R${diameter}`,
    diameter: String(diameter),
    tyre: { width: String(width), profile: String(profile) },
  };
}

function rimSize(width: number, diameter: number): WheelSize | undefined {
  if (width < 3 || width > 18 || !validDiameter(diameter)) return undefined;
  return { value: `rim-${width}-${diameter}`, label: `${width}J × ${diameter}`, diameter: String(diameter) };
}

export function wheelSizeOption(value: string): WheelSize | undefined {
  const tyre = /^(\d{3})-(\d{2})-r(\d{2}(?:\.5)?)$/.exec(value);
  if (tyre) return tyreSize(Number(tyre[1]), Number(tyre[2]), Number(tyre[3]));
  const rim = /^rim-(\d{1,2}(?:\.\d{1,2})?)-(\d{2}(?:\.5)?)$/.exec(value);
  if (rim) return rimSize(Number(rim[1]), Number(rim[2]));
}

export function isTyreWidth(value: string) {
  return /^\d{3}$/.test(value) && validTyreWidth(Number(value));
}

export function isTyreProfile(value: string) {
  return /^\d{2}$/.test(value) && validTyreProfile(Number(value));
}

export function isWheelDiameter(value: string) {
  return /^\d{2}(?:\.5)?$/.test(value) && validDiameter(Number(value));
}

export function rimBoltPatternOption(value: string) {
  const match = /^(1[012]|[3-9])x(\d{2,3}(?:\.\d{1,2})?)$/.exec(value);
  if (!match) return;
  const spacing = Number(match[2]);
  if (spacing < 80 || spacing > 250 || String(spacing) !== match[2]) return;
  return { value, label: `${match[1]} × ${spacing}` };
}

// The editor accepts one complete value, whereas free-text search scans prose.
export function normalizeWheelSize(raw: string) {
  const text = raw.trim();
  if (![tyrePattern, rimWidthFirst, rimDiameterFirst].some(pattern => text.match(pattern)?.[0] === text)) return;
  return wheelMeasurements(text).sizes[0]?.label;
}

export function normalizeBoltPattern(raw: string) {
  const text = raw.trim();
  const match = text.matchAll(boltPattern).next().value;
  if (!match || match[0] !== text) return;
  return rimBoltPatternOption(`${match[1]}x${decimal(match[2])}`)?.label;
}

export function rimBoltPatterns(title: string, description: string) {
  const rimInTitle = /\b(?:disk(?:i|in|lər[\p{L}]*)?|rims?)\b/iu.test(title);
  const explicitlyLabelled = /\b(?:pcd|bolt|disk|disklər|rims?)\b/iu;
  const options = new Map<string, NonNullable<ReturnType<typeof rimBoltPatternOption>>>();
  for (const text of [title, ...description.split(/[;\n]|\.\s/gu)]) {
    if (!rimInTitle && !explicitlyLabelled.test(text)) continue;
    for (const [, bolts, spacing] of text.matchAll(boltPattern)) {
      const option = rimBoltPatternOption(`${bolts}x${decimal(spacing)}`);
      if (option) options.set(option.value, option);
    }
  }
  return [...options.values()];
}

function singleValue(text: string, pattern: RegExp, valid: (value: string) => boolean) {
  const values = new Set([...text.matchAll(pattern)].map(match => match[1]));
  const [value] = values;
  if (values.size === 1 && valid(value)) return value;
}

export function wheelMeasurements(text: string) {
  const sizes = new Map<string, WheelSize>();
  const add = (size: WheelSize | undefined) => { if (size) sizes.set(size.value, size); };
  for (const match of text.matchAll(tyrePattern)) add(tyreSize(Number(match[1]), Number(match[2]), decimal(match[3])));
  for (const match of text.matchAll(rimWidthFirst)) add(rimSize(decimal(match[1]), decimal(match[2])));
  for (const match of text.matchAll(rimDiameterFirst)) add(rimSize(decimal(match[2]), decimal(match[1])));

  const width = singleValue(text, /^Şinin eni:[ \t]*(\d{3})[ \t]*mm[ \t]*$/gimu, isTyreWidth);
  const profile = singleValue(text, /^Profil:[ \t]*(\d{2})[ \t]*%[ \t]*$/gimu, isTyreProfile);
  const diameter = singleValue(text, /^Diametr:[ \t]*R(\d{2}(?:\.5)?)[ \t]*$/gimu, isWheelDiameter);
  const partial: WheelMeasurement[] = [];
  if (width && profile && diameter) add(tyreSize(Number(width), Number(profile), Number(diameter)));
  else if (width || profile) partial.push({ tyre: { width, profile }, diameter });

  const diameters = new Set([...sizes.values()].map(size => size.diameter));
  for (const match of text.matchAll(radialDiameter)) {
    const diameter = String(decimal(match[1]));
    if (isWheelDiameter(diameter)) diameters.add(diameter);
  }
  return { sizes: [...sizes.values()], measurements: [...sizes.values(), ...partial], diameters: [...diameters] };
}
