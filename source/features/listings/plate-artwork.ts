import type { PlateLayout, PlateNumber } from "./registration-plates";

// The display glyphs use tall bowls and an open 4, as on the photographed plates.
const numeralOutlines: Record<string, string> = {
  "0": "M32 0C51 0 63 15 63 34V66C63 86 51 100 32 100S1 86 1 66V34C1 15 13 0 32 0ZM32 15C22 15 16 23 16 34V66C16 77 22 85 32 85S48 77 48 66V34C48 23 42 15 32 15Z",
  "4": "M49 1H60Q64 1 61 5L18 73Q16 76 21 76H34Q38 76 39 72L41 60Q42 57 45 57H51Q54 57 54 61L52 75H58Q61 75 60 79L59 85Q58 88 55 88H50L49 97Q49 100 45 100H38Q34 100 35 96L36 88H4Q1 88 1 84V77Q1 74 3 70L44 5Q46 1 49 1Z",
  "9": "M31 0C51 0 63 15 63 35V62C63 85 51 100 32 100C19 100 8 94 3 84Q2 81 6 79L14 75Q17 74 19 78C22 83 26 86 32 86C42 86 48 77 48 64V58C43 63 37 66 29 66C11 66 0 52 0 34C0 15 12 0 31 0ZM31 14C21 14 15 23 15 34S21 52 31 52S48 45 48 34C48 22 41 14 31 14Z",
};

const glyphStrokes: Record<string, string> = {
  "1": "M9 23 27 8V92",
  "2": "M9 27C11 2 54 1 54 28C54 42 41 54 13 82Q9 86 9 92H55",
  "3": "M10 19C17 4 53 3 53 26C53 40 43 47 28 47H25M28 47C48 47 55 56 55 70C55 99 20 99 9 82",
  "5": "M53 8H14L11 45C31 29 55 41 55 67C55 98 22 99 9 82",
  "6": "M54 18C40 -1 9 6 9 42V66C9 101 55 103 55 68C55 37 23 37 9 55",
  "7": "M8 8H56L23 92",
  "8": "M32 47C6 47 4 8 32 8S58 47 32 47ZM32 47C1 47 0 92 32 92S63 47 32 47Z",
  A: "M7 92 31 8 57 92M15 66H49",
  B: "M10 92V8H30C61 8 62 48 31 48H10M30 48C66 48 64 92 33 92H10",
  C: "M55 18C45 3 9 0 9 33V66C9 100 43 98 55 82",
  D: "M10 8H31C48 8 56 20 56 37V63C56 80 48 92 31 92H10Z",
  E: "M54 8H10V92H54M10 48H48",
  F: "M54 8H10V92M10 48H49",
  G: "M54 18C42 2 9 4 9 33V66C9 97 42 98 54 82V53H33",
  H: "M10 8V92M54 8V92M10 49H54",
  I: "M16 8V92",
  J: "M54 8V70C54 97 23 101 9 81",
  K: "M10 8V92M54 8 10 55M29 37 57 92",
  L: "M10 8V92H55",
  M: "M8 92V8L32 74 56 8V92",
  N: "M10 92V8L54 92V8",
  O: "M32 8C47 8 55 19 55 33V67C55 82 47 92 32 92S9 82 9 67V33C9 19 17 8 32 8Z",
  P: "M10 92V8H33C62 8 62 51 33 51H10",
  Q: "M32 8C47 8 55 19 55 33V67C55 82 47 92 32 92S9 82 9 67V33C9 19 17 8 32 8ZM38 69 57 93",
  R: "M10 92V8H31C62 8 62 50 31 50H10M32 50 57 92",
  S: "M54 19C40 2 10 4 10 28C10 54 55 44 55 70C55 98 22 98 8 82",
  T: "M7 8H57M32 8V92",
  U: "M10 8V67C10 101 54 101 54 67V8",
  V: "M8 8 32 92 56 8",
  W: "M8 8 23 92 40 34 57 92 72 8",
  X: "M9 8 55 92M55 8 9 92",
  Y: "M8 8 32 48 56 8M32 48V92",
  Z: "M9 8H55L9 92H55",
};

const glyphWidths: Record<string, number> = { "1": 44, I: 32, W: 80 };
const ink = "#121414";

function glyphGroup(text: string, center: number, top: number, maxWidth: number, height: number, weight = 14) {
  const characters = [...text].filter(character => Object.hasOwn(glyphStrokes, character) || Object.hasOwn(numeralOutlines, character));
  // The photo has about one tenth of a character height between neighbours.
  const gap = 10;
  const width = characters.reduce((sum, character) => sum + (glyphWidths[character] ?? 64), 0) + Math.max(0, characters.length - 1) * gap;
  if (!width) return "";
  const scaleY = height / 100;
  const scaleX = Math.min(scaleY, maxWidth / width);
  let offset = 0;
  const glyphs = characters.map(character => {
    const outline = numeralOutlines[character];
    const transform = `translate(${offset} 0)`;
    offset += (glyphWidths[character] ?? 64) + gap;
    return outline
      ? `<path transform="${transform}" d="${outline}" fill="${ink}" fill-rule="evenodd"/>`
      : `<path transform="${transform}" d="${glyphStrokes[character]}" fill="none" stroke="${ink}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  return `<g transform="translate(${center - width * scaleX / 2} ${top}) scale(${scaleX} ${scaleY})">${glyphs.join("")}</g>`;
}

function flag(x: number, y: number) {
  return `<g transform="translate(${x} ${y})">
    <path fill="#009bd1" d="M0 0h44v7H0z"/><path fill="#eb2839" d="M0 7h44v7H0z"/><path fill="#00a550" d="M0 14h44v7H0z"/>
    <path fill="#fff" d="M23.8 7.9a3.4 3.4 0 1 0 0 5.2 2.85 2.85 0 1 1 0-5.2Z"/>
    <path fill="#fff" d="m25.5 8.7.4 1 .9-.5-.5.9 1 .4-1 .4.5.9-.9-.5-.4 1-.4-1-.9.5.5-.9-1-.4 1-.4-.5-.9.9.5Z"/>
  </g>`;
}

function separator(x: number) {
  return `<rect x="${x}" y="53" width="14" height="10" rx="1.7" fill="${ink}"/>`;
}

function chipCover(x: number, y: number, width: number) {
  return `<g transform="translate(${x} ${y})">
    <rect y="1.5" width="${width}" height="39" rx="8" fill="#625d51" opacity=".12"/>
    <rect width="${width}" height="39" rx="8" fill="url(#chip)" stroke="#d5d1c8" stroke-width="1.1"/>
    <path d="M8 1.5H${width - 8}" stroke="#fff" stroke-opacity=".86" stroke-linecap="round"/>
  </g>`;
}

export function plateArtwork(plate: PlateNumber, layout: PlateLayout, withChip = true) {
  const wide = layout === "long";
  const width = wide ? 520 : 280;
  const height = wide ? 110 : 140;
  // Optical margins from the supplied photos, scaled to the two viewBoxes.
  // Keep the hyphens outside the text groups, including for wide letters.
  const markings = wide
    ? [
        glyphGroup("AZ", 48, 56, 45, 26, 10),
        glyphGroup(plate.region, 141, 20, 100, 73),
        separator(199),
        glyphGroup(plate.series, 269, 20, 97, 73),
        separator(324),
        glyphGroup(plate.serial, 419, 20, 145, 73),
      ]
    : [
        glyphGroup("AZ", 42, 48, 42, 23, 10),
        glyphGroup(plate.region, 146, 20, 61, 43),
        glyphGroup(plate.series, 103, 76, 75, 45),
        glyphGroup(plate.serial, 202, 76, 94, 45),
      ];
  return {
    width,
    height,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="rim" x2="0" y2="1"><stop stop-color="#414852"/><stop offset=".42" stop-color="#14181e"/><stop offset="1" stop-color="#20262c"/></linearGradient>
        <linearGradient id="face" x2="0" y2="1"><stop stop-color="#fffefa"/><stop offset=".68" stop-color="#fcfbf7"/><stop offset="1" stop-color="#eeece6"/></linearGradient>
        ${withChip ? '<linearGradient id="chip" x2="0" y2="1"><stop stop-color="#fffefa"/><stop offset=".7" stop-color="#f9f7f0"/><stop offset="1" stop-color="#eeebe2"/></linearGradient>' : ""}
        <filter id="raised-glyphs" x="-5%" y="-8%" width="110%" height="120%" color-interpolation-filters="sRGB">
          <feDropShadow dx=".6" dy="1.15" stdDeviation=".75" flood-color="#202631" flood-opacity=".28" result="depth"/>
          <feOffset in="SourceAlpha" dx=".65" dy=".9" result="shifted"/>
          <feComposite in="SourceAlpha" in2="shifted" operator="out" result="upper-edge"/>
          <feFlood flood-color="#a7b0b9" flood-opacity=".55" result="light"/>
          <feComposite in="light" in2="upper-edge" operator="in" result="reflection"/>
          <feMerge><feMergeNode in="depth"/><feMergeNode in="reflection"/></feMerge>
        </filter>
      </defs>
      <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="10" fill="url(#rim)" stroke="#11161c"/>
      <rect x="4.5" y="4.5" width="${width - 9}" height="${height - 9}" rx="7" fill="none" stroke="#9aa0a6" stroke-opacity=".58"/>
      <rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="6" fill="url(#face)" stroke="#cfcac1"/>
      ${wide ? flag(25, 17) : flag(20, 19)}
      ${withChip ? (wide ? chipCover(18, 49, 60) : chipCover(208, 21, 49)) : ""}
      <g filter="url(#raised-glyphs)">${markings.join("")}</g>
    </svg>`,
  };
}
