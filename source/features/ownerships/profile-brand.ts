export const palette = [
  ["#15375c", "Lacivərd"], ["#086551", "Zümrüd"], ["#713e72", "Bənövşəyi"],
  ["#943750", "Bordo"], ["#272b33", "Qrafit"],
] as const;

function luminance(channels: number[]) {
  return channels.reduce((sum, value, index) => {
    const c = value / 255;
    return sum + [0.2126, 0.7152, 0.0722][index] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  }, 0);
}

// Keep the original hue on the cover, darkening only the accent used with white and tinted surfaces.
export function profileColors(input?: string) {
  if (!input || !/^#[a-f\d]{6}$/i.test(input)) return;
  const rgb = [1, 3, 5].map(i => parseInt(input.slice(i, i + 2), 16));
  const tint = rgb.map(v => Math.round(255 * 0.94 + v * 0.06));
  let accent = rgb;
  while ((luminance(tint) + 0.05) / (luminance(accent) + 0.05) < 4.5)
    accent = accent.map(v => Math.floor(v * 0.95));
  const hex = (values: number[]) => "#" + values.map(v => v.toString(16).padStart(2, "0")).join("");
  return { "--profile-color": input, "--b-accent": hex(accent), "--profile-tint": hex(tint) };
}
