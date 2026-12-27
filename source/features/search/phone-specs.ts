export const PHONE_CATEGORY = "65";
export const PHONE_STORAGE_FIELD = 43;
export const SIM_CARD_FIELD = 44;
export const TABLET_CATEGORY = "78";
export const noSim = /^(?:0|xeyr|yox|yoxdur|sim[- ]?kartsiz)$/;

export function phoneModelName(text: string) {
  if (/\b(?:ve ya|yaxud|or)\b/.test(text)) return undefined;

  const iphone = text.match(/\biphone\s*(\d{1,2}e?|xs|xr|se(?:\s+20(?:20|22))?|air|x)\b(?:\s+(pro max|pro|plus|mini|max|air))?/);
  if (iphone) {
    const suffix = iphone[2]?.replace(/\b[a-z]/g, letter => letter.toUpperCase());
    const model = iphone[1] === "air" ? "Air" : /^\d/.test(iphone[1]) ? iphone[1] : iphone[1].toUpperCase();
    return [`iPhone ${model}`, suffix].filter(Boolean).join(" ");
  }

  const galaxy = text.match(/\b(?:galaxy|samsung)\s*([asm]\s?\d{1,3})(?:\s*(\+|ultra|plus|fe))?(?=\W|$)/);
  if (galaxy) {
    const variant = galaxy[2] === "+" ? "Plus" : galaxy[2] === "fe" ? "FE" : galaxy[2]?.replace(/^[a-z]/, letter => letter.toUpperCase());
    return [`Galaxy ${galaxy[1].replace(/\s/g, "").toUpperCase()}`, variant].filter(Boolean).join(" ");
  }

  const redmi = text.match(/\bredmi\s+(note\s+)?(\d{1,2}[acx]?)(?:\s+(pro\+?|plus))?(?=\W|$)/);
  if (redmi) {
    const variant = redmi[3] === "pro+" ? "Pro Plus" : redmi[3]?.replace(/^[a-z]/, letter => letter.toUpperCase());
    return [`Redmi ${redmi[1] ? "Note " : ""}${redmi[2].toUpperCase()}`, variant].filter(Boolean).join(" ");
  }
}

type PhoneMemory = { storage?: string; ram?: string; hasRamEvidence: boolean };
const amount = "(\\d{1,4}(?:[.,]\\d+)?)";
const unit = "(gb|tb)";
const pair = new RegExp(`\\b${amount}\\s*${unit}?\\s*[/+]\\s*${amount}\\s*${unit}?(?=\\W|$)`, "g");
const memorySize = new RegExp(`\\b${amount}\\s*${unit}\\b`, "g");
const memoryWithLabel = (label: string) => [
  new RegExp(`\\b(?:${label})\\s*[:=-]?\\s*${amount}\\s*${unit}?(?=\\W|$)`, "g"),
  new RegExp(`\\b${amount}\\s*${unit}\\s*(?:${label})\\b`, "g"),
];
const ramLabels = memoryWithLabel("ram|operativ yaddas");
const storageLabels = memoryWithLabel("rom|daxili yaddas|(?:internal )?storage");
const capacity = (value: string, unit = "gb") => {
  const size = Number(value.replace(",", "."));
  return { size, gb: unit === "tb" ? size * 1024 : size, label: `${size} ${unit.toUpperCase()}` };
};

const unique = (values: string[]) => {
  const distinct = [...new Set(values)];
  return distinct.length === 1 ? distinct[0] : undefined;
};

function labeledMemory(text: string, patterns: RegExp[], valid: (gb: number) => boolean) {
  return patterns.flatMap(pattern => Array.from(text.matchAll(pattern), match => {
    const reading = capacity(match[1], match[2]);
    return valid(reading.gb) ? reading.label : "";
  }).filter(Boolean));
}

function textMemory(text: string): PhoneMemory {
  const pairs = Array.from(text.matchAll(pair)).flatMap(match => {
    const sorted = [capacity(match[1], match[2]), capacity(match[3], match[4])].sort((a, b) => a.gb - b.gb);
    const [ram, storage] = sorted;
    return ram.gb >= 1 && ram.gb <= 32 && storage.gb >= 32 && ram.gb < storage.gb ? [{ ram: ram.label, storage: storage.label }] : [];
  });
  const labeledRam = labeledMemory(text, ramLabels, gb => gb >= 1 && gb <= 32);
  const labeledStorage = labeledMemory(text, storageLabels, gb => gb >= 8 && gb <= 4096);
  const memory = Array.from(text.matchAll(memorySize)).flatMap(match => {
    const before = text.slice(Math.max(0, match.index - 24), match.index);
    const after = text.slice(match.index + match[0].length, match.index + match[0].length + 24);
    if (/\b(?:ram|operativ yaddas|virtual|micro\s*sd|sd kart\w*|yaddas kart\w*|bos yer)\s*[:=-]?\s*$/.test(before)
      || /^\s*(?:ram|operativ yaddas|virtual|micro\s*sd|sd kart\w*|yaddas kart\w*)\b/.test(after)) return [];
    const reading = capacity(match[1], match[2]);
    return reading.gb >= 32 && reading.gb <= 4096 ? [reading.label] : [];
  });

  return {
    ram: unique([...labeledRam, ...pairs.map(value => value.ram)]),
    storage: unique(labeledStorage.length || pairs.length ? [...labeledStorage, ...pairs.map(value => value.storage)] : memory),
    hasRamEvidence: labeledRam.length > 0 || pairs.length > 0,
  };
}

export function phoneMemory(title: string, description: string, savedStorage?: string): PhoneMemory {
  const text = textMemory(`${title}. ${description}`);
  if (!savedStorage) return text;
  const stored = savedStorage.match(/^\s*(\d{1,4}(?:[.,]\d+)?)\s*(gb|tb)?\s*$/);
  const storedReading = stored && capacity(stored[1], stored[2]);
  const saved = textMemory(savedStorage);
  const storage = storedReading && storedReading.gb >= 8 && storedReading.gb <= 4096 ? storedReading.label : saved.storage;
  // Never combine the RAM of a different configuration in the title with the saved capacity.
  const differentPair = storage && text.storage && storage !== text.storage;
  return {
    ram: saved.ram ?? (differentPair ? undefined : text.ram),
    storage: storage ?? text.storage,
    hasRamEvidence: saved.hasRamEvidence || text.hasRamEvidence,
  };
}

export function publishedPhoneRam(brand?: string, model?: string, storage?: string) {
  // Samsung's Galaxy S23 specification sheet lists 8 GB for the 128/256 GB base model.
  // https://image-us.samsung.com/SamsungUS/samsungbusiness/pdf/spec-sheets/s23/att/hhp-s23-spec-att.pdf#page=3
  return brand === "Samsung" && model === "Galaxy S23" && (storage === "128 GB" || storage === "256 GB") ? "8 GB" : undefined;
}

export function phoneCondition(text: string) {
  if (/\b(?:ehtiyat hisseleri(?: kimi| ucun)|donor telefon|for parts)\b/.test(text)) return "Ehtiyat hissələri kimi";
  if (/\b(?:temire ehtiyaci var|temir lazimdir|ekrani catlidir|ekrani siniqdir|needs repair)\b/.test(text)) return "Təmirə ehtiyacı var";
  const used = /\b(?:islenmis|islenib|istifade olunub|ikinci el|used)\b/.test(text);
  const fresh = /^yeni\b(?!\s+(?:kimi|veziyyetde))/.test(text)
    || /\b(?:yenidir|tam yeni|hec (?:vaxt )?islenmeyib|acilmamis qutu|brand new)\b/.test(text);
  return used === fresh ? undefined : used ? "İşlənmiş" : "Yeni";
}
