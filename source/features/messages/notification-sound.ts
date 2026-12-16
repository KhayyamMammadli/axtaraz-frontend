let context: AudioContext | undefined;
let lastIncomingSound = -Infinity;

export function unlockMessageSound() {
  try {
    if (!window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => undefined);
  } catch {
    // Audio support varies by browser.
  }
}

export type SoundChannel = "system" | "support";
const muted = new Map<SoundChannel,boolean>();
export function isMuted(channel: SoundChannel) {
  try { return localStorage.getItem("axtar.sound."+channel) === "off"; }
  catch { return muted.get(channel) ?? false; }
}

export function muteChannel(channel: SoundChannel, disabled: boolean) {
  muted.set(channel,disabled);
  try { localStorage.setItem("axtar.sound."+channel,disabled?"off":"on"); }
  catch { /* The preference remains in memory for this session. */ }
}

export function playMessageSound(kind: "incoming" | "sent" = "incoming", channel?: SoundChannel) {
  if (channel && isMuted(channel)) return;
  const now = performance.now();
  if (context?.state !== "running") return;
  if (kind === "incoming") {
    if (now - lastIncomingSound < 2500) return;
    lastIncomingSound = now;
  }

  const start = context.currentTime;
  const frequencies = kind === "sent" ? [520, 660] : [660, 880];
  for (const [index, frequency] of frequencies.entries()) {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const at = start + index * 0.09;
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.001, at);
    volume.gain.exponentialRampToValueAtTime(kind === "sent" ? 0.08 : 0.16, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.19);
    oscillator.connect(volume).connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      volume.disconnect();
    };
    oscillator.start(at);
    oscillator.stop(at + 0.2);
  }
}
