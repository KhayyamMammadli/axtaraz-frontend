import type { Listing } from "@/features/listings/data";
import { audioProductType } from "./audio-product-types";

type MediaEvidence = {
  title: string;
  description: string;
  item: Pick<Listing, "title" | "adType" | "audioTypeFieldValue">;
};

function normalized(text: string) {
  return text.replace(/<[^>]*>/g, " ").replace(/&quot;|&#34;/gi, '"').replace(/&nbsp;/gi, " ")
    .normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i").replace(/ə/g, "e").trim();
}

const found = (value?: string) => value ? [value] : [];

const televisionAccessories: readonly (readonly [string, RegExp])[] = [
  ["Pultlar", /\bpult(?:lar|u)?\b|\bremote control\b/],
  ["Antenlər", /\banten(?:a|i|ler)?\b/],
  ["Kronşteynlər", /\bkronsteyn(?:ler|i)?\b|\bwall mount\b/],
  ["Televizor altlıqları və stendlər", /\b(?:stend(?:ler|i)?|altli(?:q|g)(?:lar|i|lari)?|tv stand)\b/],
  ["Tünerlər", /\b(?:tuner(?:ler|i)?|resiver(?:ler|i)?|tv[ -]?box|set[ -]?top[ -]?box)\b/],
];
const televisionWords = /\b(?:televizor(?:lar|u)?|tv|(?:qd[ -]?)?oled|qled|qned|nanocell)\b/;

export function televisionProductType({ title }: MediaEvidence) {
  const text = normalized(title);
  const accessories = televisionAccessories.filter(([, pattern]) => pattern.test(text));
  const includedAccessory = /\b(?:pult(?:u|la)?|stend(?:i|le)?|ayaq(?:i|la)?)\s+(?:ile|birlikde|komplektde(?:dir)?)\b/.test(text);
  if (accessories.length && !includedAccessory) return accessories.length === 1 ? [accessories[0][0]] : [];
  return televisionWords.test(text) ? ["Televizorlar"] : [];
}

// LG identifies the exact OLED48C2 family as a 48-inch 4K webOS television.
// https://www.lg.com/ca_en/tv-soundbars/oled/oled48c2pua/
function isPublishedLgC2({ title, item }: MediaEvidence) {
  return item.adType === "offer" && /\b(?:lg\s+oled(?:\s+evo)?\s+48\s*["″”]?\s+c2|(?:lg\s+)?oled48c2(?:pua|pca|psa|pja|2lb|9lb)?)\b/.test(normalized(title));
}

const inchUnit = '(?:["″”]|duym\\b|inch(?:es)?\\b|дюйм\\p{L}*)';
const diagonal = String.raw`(\d{2,3}(?:[.,]\d+)?)\s*`;
const diagonalInText = new RegExp(String.raw`\b${diagonal}${inchUnit}`, "u");
const diagonalRange = new RegExp(String.raw`\b${diagonal}(?:${inchUnit})?\s*(?:[-–—]|ile)\s*${diagonal}${inchUnit}`, "u");
const nativeDiagonal = new RegExp(String.raw`^${diagonal}(?:${inchUnit})?$`, "u");

function inchLabel(input?: string) {
  const size = Number(input?.replace(",", "."));
  return size >= 10 && size <= 180 ? `${size}″` : undefined;
}

export function televisionScreen(evidence: MediaEvidence) {
  const title = normalized(evidence.title);
  const description = normalized(evidence.description);
  if (diagonalRange.test(title)) return [];
  const explicitTitle = inchLabel(title.match(diagonalInText)?.[1]);
  const declaredAtStart = description.match(/\b(?:diaqonal(?:i)?|ekran(?:in)? olcusu)\s*[:–—-]?\s*([0-9]{2,3}(?:[.,][0-9]+)?)/)?.[1];
  return found(explicitTitle ?? (diagonalRange.test(description) ? undefined : inchLabel(declaredAtStart)) ?? (isPublishedLgC2(evidence) ? "48″" : undefined));
}

export function nativeTelevisionScreen(text: string) {
  return found(inchLabel(normalized(text).match(nativeDiagonal)?.[1]));
}

const panelTypes: readonly (readonly [string, RegExp])[] = [
  ["QD-OLED", /\bqd[ -]?oled\b/],
  ["Neo QLED", /\bneo[ -]?qled\b/],
  ["Mini LED", /\bmini[ -]?led\b/],
  ["NanoCell", /\bnano[ -]?cell\b/],
  ["OLED", /\boled\b/],
  ["QLED", /\bqled\b/],
  ["QNED", /\bqned\b/],
  ["DLED", /\b(?:dled|direct[ -]?led)\b/],
  ["LED", /\bled\b/],
  ["LCD", /\blcd\b/],
  ["Plazma", /\b(?:plazma|plasma)\b/],
  ["CRT", /\b(?:crt|kineskop(?:lu)?)\b/],
];

function panelLabel(text: string) {
  return panelTypes.find(([, pattern]) => pattern.test(text))?.[0];
}

export function nativeTelevisionPanel(text: string) {
  return found(panelLabel(normalized(text)));
}

export function televisionPanel(evidence: MediaEvidence) {
  const description = normalized(evidence.description);
  const statedPanel = description.match(/\b(?:ekran(?:in)? (?:novu|tipi)|panel(?:in)? (?:novu|tipi))\s*[:–—-]?\s*([^.,;\n]+)/)?.[1];
  const explicitTechnology = panelLabel(description);
  return found(panelLabel(normalized(evidence.title)) ?? (statedPanel ? panelLabel(statedPanel) : undefined)
    ?? (isPublishedLgC2(evidence) ? "OLED" : undefined) ?? (explicitTechnology === "LED" ? undefined : explicitTechnology));
}

const resolutionTypes: readonly (readonly [string, RegExp])[] = [
  ["8K", /\b(?:8\s*k|4320p|7680\s*[x×]\s*4320)\b/],
  ["4K", /\b(?:4\s*k|2160p|3840\s*[x×]\s*2160|(?:ultra[ -]?)?uhd|ultra[ -]hd)\b/],
  ["QHD", /\b(?:qhd|1440p|2560\s*[x×]\s*1440)\b/],
  ["2K", /\b(?:2\s*k|2048\s*[x×]\s*1080)\b/],
  ["Full HD", /\b(?:full[ -]?hd|fhd|1080p|1920\s*[x×]\s*1080)\b/],
  ["HD", /\b(?:hd|720p|1280\s*[x×]\s*720|1366\s*[x×]\s*768)\b/],
];

function resolutionLabel(text: string) {
  return resolutionTypes.find(([, pattern]) => pattern.test(text))?.[0];
}

export function nativeTelevisionResolution(text: string) {
  return found(resolutionLabel(normalized(text)));
}

export function televisionResolution(evidence: MediaEvidence) {
  return found(resolutionLabel(normalized(evidence.title)) ?? (isPublishedLgC2(evidence) ? "4K" : undefined)
    ?? resolutionLabel(normalized(evidence.description)));
}

const smartLabel = /\b(?:smart[ -]?(?:tv|televizor)|(?:google|android) tv|webos|tizen)\b/;
const withoutSmart = /\b(?:smart(?: tv)? deyil|smart(?: tv)? (?:funksiyasi )?yoxdur|smart olmayan|non[ -]smart)\b/;

export function nativeTelevisionSmart(text: string) {
  const value = normalized(text);
  if (/^(?:0|no|false|xeyr|yox|yoxdur)$/.test(value) || withoutSmart.test(value)) return ["Xeyr"];
  return /^(?:1|yes|true|beli|var|smart)$/.test(value) || smartLabel.test(value) ? ["Bəli"] : [];
}

export function televisionSmart(evidence: MediaEvidence) {
  const text = normalized(`${evidence.title}. ${evidence.description}`);
  if (withoutSmart.test(text)) return ["Xeyr"];
  return smartLabel.test(text) || isPublishedLgC2(evidence) ? ["Bəli"] : [];
}

const wireless = /\b(?:simsiz|naqilsiz|wireless|bluetooth|wi[ -]?fi)\b/;
const wired = /\b(?:naqilli|simli|kabel ile|wired)\b/;
const withoutWireless = /\b(?:bluetooth|simsiz|wireless)(?: (?:desteyi|funksiyasi))? (?:yoxdur|deyil|desteklemir)\b/;
const noAudioConnection = new Set(["music-and-films", "other"]);

export function nativeAudioConnection(text: string) {
  const value = normalized(text);
  return [wireless.test(value) && !withoutWireless.test(value) ? "Simsiz" : undefined, wired.test(value) ? "Naqilli" : undefined].filter(label => label !== undefined);
}

export function audioConnection({ title, description, item }: MediaEvidence) {
  const type = audioProductType(item.title, item.audioTypeFieldValue);
  if (!type || noAudioConnection.has(type)) return [];
  const explicit = normalized(`${title}. ${description}`);
  const labels = nativeAudioConnection(explicit);
  if (labels.length || withoutWireless.test(explicit) || item.adType !== "offer") return labels;

  // https://support.apple.com/en-gb/111851 and https://global.jbl.com/bluetooth-speakers/JBLFLIP6BLUAM.html
  const model = normalized(title);
  if (type === "headphones" && /\bairpods\s+pro\s*\(?2(?:nd|\s*[- ]ci)?\b/.test(model)) return ["Simsiz"];
  if (type === "speakers" && /\bjbl\s+flip\s*6\b/.test(model)) return ["Simsiz"];
  return labels;
}
