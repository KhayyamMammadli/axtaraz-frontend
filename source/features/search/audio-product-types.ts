import type { Listing } from "@/features/listings/data";

export const AUDIO_VIDEO_CATEGORY = "66";
export const AUDIO_PRODUCT_TYPE_FIELD = 45;

export const AUDIO_PRODUCT_TYPES = {
  headphones: "Qulaqlıqlar",
  speakers: "Dinamik və sabvuferlər",
  microphones: "Mikrofonlar",
  "home-theaters": "Ev kinoteatrları",
  "mp3-players": "MP3-pleyerlər",
  "stereo-systems": "Musiqi mərkəzləri, maqnitolalar",
  "music-and-films": "Musiqi və kinolar",
  projectors: "Proyektorlar",
  "smart-glasses": "Smart eynəklər",
  "video-players": "Video, DVD və Blu-ray pleyerlər",
  camcorders: "Videokameralar",
  other: "Digər",
} as const;

export type AudioProductType = keyof typeof AUDIO_PRODUCT_TYPES;

export function matchesAudioType(item: Pick<Listing, "title" | "audioTypeFieldValue">, selected?: AudioProductType | AudioProductType[]) {
  if (!selected) return true;
  const type = audioProductType(item.title, item.audioTypeFieldValue);
  return type !== undefined && (Array.isArray(selected) ? selected.includes(type) : selected === type);
}

export function isAudioProductType(value: unknown): value is AudioProductType {
  return typeof value === "string" && Object.hasOwn(AUDIO_PRODUCT_TYPES, value);
}

const audioProductTypes = Object.keys(AUDIO_PRODUCT_TYPES).filter(isAudioProductType);
const normalizeTypeLabel = (text: string) => text.trim().normalize("NFKC").toLowerCase().replace(/\u0307/g, "").replace(/ı/g, "i");
const structuredTypes = new Map<string, AudioProductType>([
  ["3963", "headphones"],
  ["3957", "speakers"],
  ["dinamiklər", "speakers"],
  ["45151", "microphones"],
  ["46625", "home-theaters"],
  ["3956", "mp3-players"],
  ["3960", "stereo-systems"],
  ["3962", "music-and-films"],
  ["7430", "projectors"],
  ["46513", "smart-glasses"],
  ["3958", "video-players"],
  ["3959", "camcorders"],
  ["3964", "other"],
  ...audioProductTypes.map(value => [normalizeTypeLabel(AUDIO_PRODUCT_TYPES[value]), value] as const),
]);
const singleWordTypes: Partial<Record<AudioProductType, RegExp>> = {
  headphones: /^(?:qulaq(?:l|c)[ıi](?:q(?:lar(?:[ıi]|[ıi]n)?)?|ğ[ıi](?:n)?)|airpods?|earpods?|headphones?|headsets?|earbuds?|earphones?|наушник(?:и|ов)?)$/u,
  speakers: /^(?:dinamik(?:l[əe]r(?:i)?|i)?|s[əe]sucaldan(?:lar|[ıi])?|sabvufer(?:l[əe]r)?|speakers?|soundbars?|subwoofers?|kolonka(?:lar)?|колонк[аи]|динамик(?:и)?|саундбар|сабвуфер)$/u,
  microphones: /^(?:mikrofon(?:lar(?:[ıi])?|u)?|microphones?|микрофон(?:ы|а)?)$/u,
  projectors: /^(?:proy?ektor(?:lar|u)?|projectors?|проектор(?:ы)?)$/u,
  camcorders: /^(?:videokamera(?:lar|s[ıi])?|camcorders?|видеокамер[аы])$/u,
};
const multiWordTypes: Partial<Record<AudioProductType, RegExp>> = {
  "home-theaters": /(?:^| )(?:ev kinoteatr\p{L}*|home theat(?:er|re)s?)(?= |$)/u,
  "mp3-players": /(?:^| )mp3 (?:pley[ae]r\p{L}*|players?)(?= |$)/u,
  "stereo-systems": /(?:^| )(?:musiqi mərkəz\p{L}*|maqnitol\p{L}*|stereo systems?)(?= |$)/u,
  "smart-glasses": /(?:^| )(?:smart eynək\p{L}*|smart glasses)(?= |$)/u,
  "video-players": /(?:^| )(?:video|dvd|blu ray) (?:pley[ae]r\p{L}*|players?)(?= |$)/u,
};
const accessoryWords = [
  /^(?:aksessuar(?:lar)?|accessor(?:y|ies)|qab(?:[ıi]|lar(?:[ıi])?)?|qutu(?:su|lar(?:ı)?)?|q[ıi]l[ıi]f(?:lar(?:[ıi])?)?|çexol|örtük|covers?|cases?|earpads?|ambu[şs]ur(?:lar)?)$/u,
  /^(?:adapter(?:i|l[əe]r)?|chargers?|kabel(?:i|l[əe]r)?|cables?|naqil|stend(?:i)?|stands?|dayaq|tutaca(?:q|ğ[ıi])|holders?|чехол|футляр|кабел[ьи]|подставка|держатель)$/u,
];
const jblSpeakers = /^(?:flip|charge|go|xtreme|boombox|partybox|clip)$/;

/** Field 45 stores the official option index or the older option label. Unfilled fields fall back to the title. */
export function audioProductType(title: string, fieldValue?: string | number | null): AudioProductType | undefined {
  const structured = fieldValue != null ? normalizeTypeLabel(String(fieldValue)) : "";
  if (structured) return structuredTypes.get(structured);

  const words = title.normalize("NFKC").toLowerCase().replace(/\u0307/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.some(word => accessoryWords.some(pattern => pattern.test(word)))) return undefined;

  const phrase = words.join(" ");
  const matches = new Set(audioProductTypes.filter(type =>
    words.some(word => singleWordTypes[type]?.test(word)) || multiWordTypes[type]?.test(phrase)));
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
