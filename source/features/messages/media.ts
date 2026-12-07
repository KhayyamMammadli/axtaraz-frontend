/** One file of a message: a single image may be up to 15 MB */
export const messageMediaLimits = {
  image: 15 * 1024 * 1024,
  voice: 15 * 1024 * 1024,
};

/** When one message carries several images (`images[]`) each of them may be up to 10 MB */
export const messageMultiImageLimit = 10 * 1024 * 1024;
export const maxMessageImages = 10;

export const maxVoiceSeconds = 60;

export type MessageMediaKind = keyof typeof messageMediaLimits;
/** `files` is set only when several images are sent in one message; `file` is then the first of them */
export type MessageAttachment = { kind: MessageMediaKind; file: File; files?: File[] };

export function isMessageContentFile(file: string) {
  return /^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,254}$/.test(file);
}

export function isSupportedImageFile(file: { size: number; type: string; name: string }, limit: number) {
  return file.size > 0 && file.size <= limit && file.type !== "image/svg+xml" && !/\.svg$/i.test(file.name);
}
