type Evidence = { title: string; description: string };

export function electronicsChoice(labels: readonly (readonly [string, RegExp])[]) {
  const read = ({ title, description }: Evidence) => {
    const text = `${title}. ${description}`;
    return labels.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
  };
  return Object.assign(read, { labels: labels.map(([label]) => label) });
}

export const consolePlatform = electronicsChoice([
  ["PlayStation 5", /\b(?:playstation\s*5|ps5)\b/],
  ["PlayStation 4", /\b(?:playstation\s*4|ps4)\b/],
  ["PlayStation 3", /\b(?:playstation\s*3|ps3)\b/],
  ["Xbox Series X", /\bxbox\s+series\s+x\b/],
  ["Xbox Series S", /\bxbox\s+series\s+s\b/],
  ["Xbox One", /\bxbox\s+one\b/],
  ["Nintendo Switch", /\bnintendo\s+switch\b/],
]);

export const cameraSystem = electronicsChoice([
  ["DSLR", /\b(?:dslr|guzgulu fotoaparat)\b/],
  ["Güzgüsüz", /\b(?:mirrorless|guzgusuz)\b/],
  ["Kompakt", /\b(?:kompakt fotoaparat|point and shoot|kamera sistemi:[ \t]*kompakt)\b/],
]);

export function watchSize({ title, description }: Evidence) {
  const size = title.match(/\b(\d{2})\s*mm\b/)?.[1]
    ?? description.match(/\b(?:korpus|case size|olcu)\s*:?\s*(\d{2})\s*mm\b/)?.[1];
  return size && Number(size) >= 25 && Number(size) <= 60 ? [`${size} mm`] : [];
}

export function watchModel({ title }: Evidence) {
  const series = title.match(/\b(?:apple\s+)?watch\s+(series\s+\d{1,2}|ultra(?:\s+\d)?|se(?:\s+\d)?)\b/);
  if (series) return [`Apple Watch ${series[1].replace(/^(series|ultra|se)/, name => name === "se" ? "SE" : name[0].toUpperCase() + name.slice(1))}`];
  const band = title.match(/\b(?:xiaomi\s+)?(?:smart|mi)\s+band\s+(\d{1,2})(?:\s+(pro))?\b/);
  return band ? [`Xiaomi Smart Band ${band[1]}${band[2] ? " Pro" : ""}`] : [];
}

export function tabletModel({ title }: Evidence) {
  const generation = title.match(/\bipad(?:\s+(air|mini|pro))?\s+(\d{1,2})\s*-?(?:cu|ci|nu|ni)?\s*(?:nesil|gen(?:eration)?)\b/);
  if (!generation) return [];
  const variant = generation[1]?.replace(/^[a-z]/, letter => letter.toUpperCase());
  return [["iPad", variant, generation[2]].filter(Boolean).join(" ")];
}

export const tabletConnection = electronicsChoice([
  ["Wi-Fi", /\bwi[ -]?fi\b/], ["Mobil şəbəkə", /\b(?:cellular|sim kartli|4g|lte|5g|sebeke:[ \t]*mobil sebeke)\b/],
]);

export const accessoryConnection = electronicsChoice([
  ["Simsiz", /\b(?:simsiz|wireless|bluetooth)\b/], ["Naqilli", /\b(?:naqilli|wired)\b/],
]);

export const monitorPanel = electronicsChoice([
  ["IPS", /\bips\b/], ["TN", /\btn\b/], ["VA", /\bva(?:\s+panel)?\b/], ["OLED", /\boled\b/],
]);

export function monitorRefresh({ title, description }: Evidence) {
  const value = `${title}. ${description}`.match(/\b(\d{2,3})\s*hz\b/)?.[1];
  return value && Number(value) >= 24 && Number(value) <= 600 ? [`${value} Hz`] : [];
}

export function wifiStandard({ title, description }: Evidence) {
  const value = `${title}. ${description}`.match(/\bwi[ -]?fi\s*([4-7]e?)\b/)?.[1];
  return value ? [`Wi-Fi ${value.toUpperCase()}`] : [];
}

export const printerType = electronicsChoice([
  ["Lazer", /\b(?:lazer|laser|laserjet)\b/],
  ["Mürəkkəb püskürtməli", /\b(?:inkjet|murekkeb puskur(?:t)?meli)\b/],
  ["Termal", /\b(?:termal|thermal)\b/],
]);

export const duplexPrinting = electronicsChoice([
  ["Bəli", /\b(?:ikiterefli cap|duplex printing)\b(?![ \t]*:?[ \t]*(?:deyil|yoxdur|xeyr)\b)/],
  ["Xeyr", /\b(?:ikiterefli cap|duplex printing)[ \t]*:?[ \t]*(?:yoxdur|xeyr)\b/],
]);

export const computerUsage = electronicsChoice([
  ["Oyun", /\b(?:teyinat:[ \t]*oyun|gaming pc|oyun ucun|ofis ve oyun ucun)\b/],
  ["Ofis", /\b(?:teyinat:[ \t]*ofis|office pc|ofis ucun|ofis ve oyun ucun)\b/],
]);
