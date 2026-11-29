export const messageMediaLimits = {
  image: 10 * 1024 * 1024,
  voice: 15 * 1024 * 1024,
};

export const maxVoiceSeconds = 60;

export type MessageMediaKind = keyof typeof messageMediaLimits;
export type MessageAttachment = { kind: MessageMediaKind; file: File };

export function isMessageContentFile(file: string) {
  return /^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,254}$/.test(file);
}
