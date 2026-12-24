type LaptopText = { title: string; description: string };

// Text here is already normalized by electronicsInventory.
type SpecReader = (text: string, label: (...parts: string[]) => string) => string[];

function exactMentions(pattern: RegExp): SpecReader {
  return (text, label) => Array.from(text.matchAll(pattern)).flatMap(match => {
    const start = match.index;
    const before = text.slice(0, start);
    const after = text.slice(start + match[0].length);
    const lowerBound = /\b(?:minimum|min\.?|en azi|at least)\s*$/.test(before)
      || /^\s*(?:\+|ve\s+(?:daha\s+)?(?:yuxari|yeni|guclu|boyuk)\b|or\s+better\b|and\s+(?:above|newer)\b)/.test(after);
    const rangeEnd = /\d\s*[-–—]\s*$/.test(before);
    const negated = /^\s*(?:deyil|yoxdur)\b/.test(after);
    return lowerBound || rangeEnd || negated ? [] : [label(...match.slice(1))].filter(Boolean);
  });
}

function uniqueSpec({ title, description }: LaptopText, read: (text: string) => string[]) {
  // A seller can mention conflicting configurations. Offer only unambiguous values.
  const values = [...new Set([...read(title), ...read(description)])];
  return values.length === 1 ? values : [];
}

const processorCode = /\b(?:i[3579][- ]?\d{4,5}(?:g\d|[a-z]{0,3})|ryzen [3579] \d{4,5}[a-z]{0,3})\b/i;

export function laptopProcessorCode(text: string, exact = false) {
  const code = text.trim().match(processorCode)?.[0];
  if (!code || (exact && code !== text.trim())) return;
  return code.toUpperCase().replace(/^I([3579])[- ]?/, "i$1-").replace(/^RYZEN/, "Ryzen");
}

const intelCore = exactMentions(/\b(?:(?:intel\s+)?core\s+)?(i[3579])(?:(?:\s*[- ]\s*)?\d{4,5}(?:g\d|[a-z]{0,3}))?\b/g);
const intelUltra = exactMentions(/\b(?:intel\s+)?core\s+ultra\s+([579])(?:\s+\d{3}[a-z]{1,2})?\b/g);
const amdRyzen = exactMentions(/\b(?:amd\s+)?ryzen\s+(?:(ai)\s+)?([3579])(?:\s+\d{3,5}[a-z]{0,3})?\b/g);
// The AMD prefix disambiguates A-series chips from paper sizes and device model numbers.
const amdA = exactMentions(/\bamd\s+(a(?:3|4|6|8|9|10|12))(?:[- ]\d{3,5}[a-z]{0,2})?\b/g);
const amdAthlon = exactMentions(/\b(?:amd\s+)?athlon(?:\s+(?:gold|silver))?(?:\s+\d{3,5}[a-z]{0,2})?\b/g);
const appleSilicon = exactMentions(/\b(?:apple\s+)?(m[1-9](?:\s+(?:pro|max|ultra))?|a18\s+pro)\b/g);

export function laptopProcessor(spec: LaptopText) {
  const isApple = /\b(?:apple|macbook)\b/.test(`${spec.title} ${spec.description}`);
  return uniqueSpec(spec, text => [
    ...intelCore(text, family => family),
    ...intelUltra(text, tier => `Core Ultra ${tier}`),
    ...amdA(text, code => "AMD " + code.toUpperCase()),
    ...amdAthlon(text, () => "AMD Athlon"),
    ...amdRyzen(text, (ai, tier) => ai ? `Ryzen AI ${tier}` : `Ryzen ${tier}`),
    ...(isApple ? appleSilicon(text, chip => chip.replace(/^\w/, letter => letter.toUpperCase())) : []),
  ]);
}

export function laptopProcessorLabel(value: string) {
  if (/^i[3579]$/.test(value)) return `Intel Core ${value}`;
  if (value.startsWith("Core Ultra")) return `Intel ${value}`;
  if (value.startsWith("AMD ")) return value;
  if (value.startsWith("Ryzen")) return `AMD ${value}`;
  return `Apple ${value.replace(/\b(?:pro|max|ultra)\b/g, word => word[0].toUpperCase() + word.slice(1))}`;
}

const nvidia = exactMentions(/\b(rtx|gtx|mx)\s*(\d{3,4})(?:\s*(ti(?:\s+super)?|super))?\b/g);
const amdGraphics = exactMentions(/\b(?:radeon\s+)?(rx)\s*(\d{4}[ms]?)(?:\s+(xtx|xt|gre))?\b/g);
const radeonMobile = exactMentions(/\b(?:amd\s+)?radeon\s+(680m|hd\s+\d{4}m?|pro\s+(?:wx\s+)?\d{3,4}[mx]?|graphics)\b/g);
const intelIntegrated = exactMentions(/\bintel\s+(iris xe|uhd graphics)\b/g);
const intelGraphics = exactMentions(/\b(intel\s+arc)\s+([ab]\d{3}m?)\b/g);

function graphicsModel(series: string, model: string, suffix?: string) {
  return [series, model, suffix].filter(Boolean).join(" ").toUpperCase().replace(/^INTEL ARC/, "Intel Arc");
}

export function laptopGraphics(spec: LaptopText) {
  return uniqueSpec(spec, text => [
    ...nvidia(text, graphicsModel),
    ...amdGraphics(text, graphicsModel),
    ...intelGraphics(text, graphicsModel),
    ...intelIntegrated(text, code => code === "iris xe" ? "Intel Iris Xe" : "Intel UHD Graphics"),
    ...radeonMobile(text, code => "AMD Radeon " + code.toUpperCase().replace(/^PRO /, "Pro ").replace(/^GRAPHICS$/, "Graphics")),
  ]);
}

const screenInches = exactMentions(/\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:[-–]\s*)?(?:["“”„″]|''|′′|(?:inch(?:es)?|duym)\b)/g);

export function laptopScreenSize(spec: LaptopText) {
  return uniqueSpec(spec, text => screenInches(text, amount => {
    const inches = Number(amount.replace(",", "."));
    return inches >= 7 && inches <= 21 ? `${inches}″` : "";
  }));
}
