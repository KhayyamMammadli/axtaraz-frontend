import type { Recovery } from "./search-recovery";

export async function bestRecovery(options: Recovery[], count: (query: string) => Promise<number>, signal: AbortSignal) {
  let best: (Recovery & { count: number }) | undefined;
  let next = 0;
  async function worker() {
    while (!signal.aborted && next < options.length) {
      const option = options[next++];
      const total = await count(option.query).catch(() => undefined);
      if (signal.aborted) return;
      if (total !== undefined && Number.isSafeInteger(total) && total > 0 && (!best || total > best.count)) {
        best = { ...option, count: total };
      }
    }
  }
  // Restrict parallel reads and stop immediately after navigation.
  await Promise.all([worker(), worker()]);
  return signal.aborted ? undefined : best;
}

export function recoveryLabel(choice: Recovery & { count?: number }) {
  const { removed, count, label, query } = choice;
  if (!removed || !count) return `«${label}» filtrini sil${count ? ` · ${count} elan` : ""}`;

  const params = new URLSearchParams(query);
  const prefix = params.get("tel_prefix");
  if (removed === "tel_digits" && prefix) {
    return prefix.includes("|")
      ? `Seçilmiş prefikslərlə ${count} elanı göstər`
      : `0${prefix} prefiksli ${count} elanı göstər`;
  }
  if (removed === "tel_prefix" && params.has("tel_digits")) {
    return `Digər prefikslərdə ${count} elanı göstər`;
  }
  return `Digər ${count} nömrəni göstər`;
}
