export const MOBILE_NUMBERS_CATEGORY = "71";
export const MOBILE_OPERATOR_FIELD = 53;
export const MOBILE_NUMBER_FIELD = 54;

// Numbering plan prefixes are independent of the current operator because numbers can be ported.
export const mobilePrefixes = ["10", "50", "51", "55", "60", "70", "77", "99"] as const;
export const mobilePrefixGroups = ["10|50|51", "55|99", "70|77"] as const;
export type MobileNumber = { prefix: string; digits: string };
export const emptyMobileNumber: MobileNumber = { prefix: "", digits: "" };
export const mobilePatternLabels = { repeat: "Eyni son 3", mirror: "Güzgü sonluq", sequence: "Ardıcıl son 3", pairs: "Qoşa sonluq" } as const;
type Pattern = keyof typeof mobilePatternLabels;
export type MobileNumberQuery = MobileNumber & { mode?: "anywhere"; pattern?: Pattern };

export function isMobilePrefix(prefix?: string): boolean {
  return mobilePrefixes.some(candidate => candidate === prefix);
}

function isMobileSearchPrefix(prefix: string): boolean {
  return isMobilePrefix(prefix) || mobilePrefixGroups.some(group => group === prefix);
}

export function validMobileNumber(number: MobileNumber): boolean {
  return isMobilePrefix(number.prefix) && /^\d{7}$/.test(number.digits);
}

export function parseMobileNumber(input?: string): MobileNumber | undefined {
  if (!input || !/^[+\d\s()‐‑–—-]+$/.test(input)) return undefined;
  let digits = input.replace(/\D/g, "");
  if (digits.length === 14 && digits.startsWith("00994")) digits = digits.slice(5);
  else if (digits.length === 12 && digits.startsWith("994")) digits = digits.slice(3);
  else if (digits.length === 10 && digits.startsWith("0")) digits = digits.slice(1);
  const number = { prefix: digits.slice(0, 2), digits: digits.slice(2) };
  return validMobileNumber(number) ? number : undefined;
}

function subscriberGroups(digits: string) {
  return [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 7)];
}

export function localMobileNumberText({ prefix, digits }: MobileNumber) {
  return [`0${prefix}`, ...subscriberGroups(digits)].join(" ");
}

export function mobileNumberText({ prefix, digits }: MobileNumber) {
  return [`+994 ${prefix}`, ...subscriberGroups(digits)].join(" ");
}

const numberInTitle = /(?:\+?\d|\(\d)[\d()\s‐‑–—-]*\d/g;

export function mobileNumberCardTitle(title: string, number: MobileNumber) {
  if (!validMobileNumber(number)) return title;
  const separator = "[\\s()‐‑–—-]*";
  const national = [...number.prefix, ...number.digits].join(separator);
  const duplicate = new RegExp(`(^|[^\\d+])(?:(?:\\+?994|00994|0)${separator})?${national}(?!\\d)`, "g");
  const text = title.replace(duplicate, "$1");
  return text === title ? title
    : text.replace(/\(\s*\)/g, "").replace(/^[\s·|:(),‐‑–—-]+|[\s·|:(),‐‑–—-]+$/g, "").replace(/\s{2,}/g, " ");
}

export function mobileNumberFromListing(title: string, stored?: string | number): MobileNumber | undefined {
  const explicit = parseMobileNumber(stored?.toString());
  if (explicit) return explicit;

  const candidates = new Map<string, MobileNumber>();
  const possibleNumbers = title.match(numberInTitle) ?? [];
  for (const candidate of possibleNumbers) {
    const number = parseMobileNumber(candidate);
    if (number) candidates.set(mobileNumberText(number), number);
  }
  return candidates.size === 1 ? candidates.values().next().value : undefined;
}

function matchPattern(digits: string, pattern?: Pattern) {
  const [a, b, c, d] = digits.slice(-4);
  switch (pattern) {
    case "repeat": return b === c && c === d;
    case "mirror": return a === d && b === c && a !== b;
    case "sequence": return Math.abs(Number(b) - Number(c)) === 1 && Number(b) - Number(c) === Number(c) - Number(d);
    case "pairs": return a === b && c === d && a !== c;
    default: return true;
  }
}

export function mobileNumberMatches(number: MobileNumber, query: MobileNumberQuery): boolean {
  if (query.prefix && !query.prefix.split("|").includes(number.prefix)) return false;
  if (!matchPattern(number.digits, query.pattern)) return false;
  if (query.mode === "anywhere") return number.digits.includes(query.digits);
  return [...query.digits].every((digit, index) => digit === "?" || digit === number.digits[index]);
}

export const mobileNumberParams = ["tel_prefix", "tel_digits", "tel_mode", "tel_pattern"] as const;

export function parseMobileNumberQuery(get: (key: string) => string | undefined): MobileNumberQuery | undefined {
  const prefix = get("tel_prefix") ?? "";
  const digits = get("tel_digits") ?? "";
  const mode = get("tel_mode") === "anywhere" ? "anywhere" : undefined;
  const pattern = get("tel_pattern");
  const result: MobileNumberQuery = {
    prefix: isMobileSearchPrefix(prefix) ? prefix : "",
    digits: (mode === "anywhere" ? /^\d{0,7}$/ : /^[\d?]{0,7}$/).test(digits) && /\d/.test(digits) ? digits : "",
    mode,
    pattern: pattern && Object.hasOwn(mobilePatternLabels, pattern) ? pattern as Pattern : undefined,
  };
  return result.prefix || result.digits || result.pattern ? result : undefined;
}

export function writeMobileNumberQuery(params: URLSearchParams, filter?: MobileNumberQuery) {
  for (const key of mobileNumberParams) params.delete(key);
  if (filter?.prefix) params.set("tel_prefix", filter.prefix);
  if (filter?.digits) {
    params.set("tel_digits", filter.digits);
    if (filter.mode) params.set("tel_mode", filter.mode);
  }
  if (filter?.pattern) params.set("tel_pattern", filter.pattern);
}
