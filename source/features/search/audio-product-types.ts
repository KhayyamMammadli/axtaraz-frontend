import type { Listing } from "@/features/listings/data";

export const AUDIO_VIDEO_CATEGORY = "66";
export const AUDIO_PRODUCT_TYPE_FIELD = 45;

export const AUDIO_PRODUCT_TYPES = {
  headphones: "Qulaqlıqlar",
  speakers: "Dinamiklər",
  microphones: "Mikrofonlar",
} as const;

export type AudioProductType = keyof typeof AUDIO_PRODUCT_TYPES;

export function isAudioProductType(value: unknown): value is AudioProductType {
  return typeof value === "string" && Object.hasOwn(AUDIO_PRODUCT_TYPES, value);
}

const audioProductTypes = Object.keys(AUDIO_PRODUCT_TYPES).filter(isAudioProductType);
const structuredTypes = new Map<string, AudioProductType>([
  ["3963", "headphones"],
  ["qulaqlıqlar", "headphones"],
  ["3957", "speakers"],
  ["dinamik və sabvuferlər", "speakers"],
  ["45151", "microphones"],
  ["mikrofonlar", "microphones"],
]);
const keywords: Record<AudioProductType, RegExp> = {
  headphones: /^(?:qulaq(?:l|c)[ıi](?:q(?:lar(?:[ıi]|[ıi]n)?)?|ğ[ıi](?:n)?)|airpods?|earpods?|headphones?|headsets?|earbuds?|earphones?|наушник(?:и|ов)?)$/u,
  speakers: /^(?:dinamik(?:l[əe]r(?:i)?|i)?|s[əe]sucaldan(?:lar|[ıi])?|sabvufer(?:l[əe]r)?|speakers?|soundbars?|subwoofers?|kolonka(?:lar)?|колонк[аи]|динамик(?:и)?|саундбар|сабвуфер)$/u,
  microphones: /^(?:mikrofon(?:lar(?:[ıi])?|u)?|microphones?|микрофон(?:ы|а)?)$/u,
};
const accessoryWords = [
  /^(?:aksessuar(?:lar)?|accessor(?:y|ies)|qab(?:[ıi]|lar(?:[ıi])?)?|qutu(?:su|lar(?:ı)?)?|q[ıi]l[ıi]f(?:lar(?:[ıi])?)?|çexol|örtük|covers?|cases?|earpads?|ambu[şs]ur(?:lar)?)$/u,
  /^(?:adapter(?:i|l[əe]r)?|chargers?|kabel(?:i|l[əe]r)?|cables?|naqil|stend(?:i)?|stands?|dayaq|tutaca(?:q|ğ[ıi])|holders?|чехол|футляр|кабел[ьи]|подставка|держатель)$/u,
];
const jblSpeakers = /^(?:flip|charge|go|xtreme|boombox|partybox|clip)$/;

/** Field 45 stores the official option index or the older option label. Unfilled fields fall back to the title. */
export function audioProductType(title: string, fieldValue?: string | number | null): AudioProductType | undefined {
  const structured = fieldValue?.toString().trim().normalize("NFKC").toLocaleLowerCase("az");
  if (structured) return structuredTypes.get(structured);

  const words = title.normalize("NFKC").toLowerCase().replace(/\u0307/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.some(word => accessoryWords.some(pattern => pattern.test(word)))) return undefined;

  const matches = new Set(audioProductTypes.filter(type => words.some(word => keywords[type].test(word))));
  for (let index = 0; index + 1 < words.length; index++) {
    const [brand, model] = [words[index], words[index + 1]];
    if (brand === "galaxy" && model === "buds") matches.add("headphones");
    if (brand === "jbl" && jblSpeakers.test(model)) matches.add("speakers");
  }
  // Mixed bundles and ambiguous titles do not count toward any one type.
  return matches.size === 1 ? matches.values().next().value : undefined;
}

type AudioListing = Pick<Listing, "id" | "title"> & { audioTypeFieldValue?: string | number | null };

export function audioProductTypeOptions(listings: readonly AudioListing[]) {
  const counts = new Map<AudioProductType, number>();
  const seen = new Set<Listing["id"]>();
  for (const { id, title, audioTypeFieldValue } of listings) {
    if (seen.has(id)) continue;
    seen.add(id);
    const type = audioProductType(title, audioTypeFieldValue);
    if (type) counts.set(type, (counts.get(type) ?? 0) + 1);
  }
  return audioProductTypes.flatMap(value => {
    const count = counts.get(value);
    return count ? [{ value, label: AUDIO_PRODUCT_TYPES[value], count }] : [];
  });
}
