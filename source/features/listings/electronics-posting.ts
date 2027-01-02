import type { ListingFieldOption as Field } from "./edit-api";

type Section = { title: string; ids: number[] };
type Layout = {
  first?: number[];
  steps?: number[][];
  groups: Section[];
};

// These IDs belong to the published form, not to new virtual inputs.
// Added fields stay accessible even if the catalogue changes.
const computer: Section = { title: "Prosessor və videokart", ids: [168, 296, 173, 169] };
const memory: Section = { title: "Yaddaş və RAM", ids: [166, 167, 171, 172] };
const screen: Section = { title: "Ekran və kamera", ids: [267, 270, 298, 271, 299, 272, 268] };

const layouts = new Map<string, Layout>([
  ["30", { first: [151, 152, 153], groups: [] }],
  ["65", { steps: [[41], [13], [42, 43]], groups: [
    { title: "SIM-kart və RAM", ids: [44, 159] },
    screen,
    { title: "Texniki göstəricilər", ids: [265, 266, 160, 161, 269, 273] },
  ] }],
  ["66", { steps: [[45], [46, 47, 35]], groups: [
    { title: "Səs və istifadə", ids: [275, 276, 277, 279, 281] },
    { title: "Bağlantı və batareya", ids: [274, 280, 278, 273] },
  ] }],
  ["67", { groups: [
    { title: "Ekran", ids: [283, 284, 285, 286, 288, 289, 290] },
    { title: "Yaddaş, prosessor və portlar", ids: [171, 172, 173, 287] },
  ] }],
  ["68", { groups: [
    { title: "Qoşulma və enerji", ids: [292, 274, 266, 293] },
    { title: "Klaviatura və siçan", ids: [294, 295] },
  ] }],
  ["69", { groups: [
    memory, computer,
    { title: "Ekran və portlar", ids: [297, 298, 299, 272, 287] },
    { title: "Noutbukun növü və sistemi", ids: [300, 301, 170] },
  ] }],
  ["70", { steps: [[51], [46]], groups: [
    { title: "Konsolun xüsusiyyətləri", ids: [307, 52, 306, 304, 303, 305] },
  ] }],
  ["71", { groups: [] }],
  ["72", { steps: [[55], [35]], groups: [
    { title: "Ekran və görüntü", ids: [58, 56, 57, 272, 290] },
    { title: "Smart TV, səs və bağlantı", ids: [59, 310, 279, 304, 309] },
  ] }],
  ["73", { groups: [{ title: "Şəbəkə və portlar", ids: [312, 315, 313, 314] }] }],
  ["74", { groups: [
    { title: "Çap imkanları", ids: [317, 318, 320, 321, 323] },
    { title: "Ofis texnikası", ids: [319, 322] },
  ] }],
  ["75", { groups: [
    { title: "Kamera və görüntü", ids: [325, 268, 303, 327, 330] },
    { title: "Obyektiv və stabilizasiya", ids: [329, 328] },
    { title: "Bağlantı və yaddaş kartı", ids: [326, 331] },
  ] }],
  ["76", { steps: [[63], [35], [13, 64, 65]], groups: [
    { title: "Ekran və korpus", ids: [267, 270, 333, 273] },
    { title: "Uyğunluq və batareya", ids: [334, 326, 332, 266, 278] },
  ] }],
  ["77", { groups: [
    { title: "Kompüterin növü və sistemi", ids: [336, 335, 170] },
    memory, computer,
  ] }],
  ["78", { first: [67], steps: [[66], [35], [67]], groups: [
    { title: "Yaddaş və şəbəkə", ids: [52, 159, 337, 44] },
    screen,
    { title: "Sistem, port və batareya", ids: [338, 269, 266, 265] },
  ] }],
]);

export const electronicsLayout = (category: string) => layouts.get(category);

export function electronicsDetails(layout: Layout, extra: Field[]) {
  const remaining = new Set(extra);
  const sections = [];
  for (const { title, ids } of layout.groups) {
    const fields = ids.flatMap(id => extra.filter(f => f.id === id && !f.required && remaining.has(f)));
    // A single applicable specification is quicker to fill inline.
    if (fields.length < 2) continue;
    for (const field of fields) remaining.delete(field);
    sections.push({ title, fields });
  }
  return { basic: [...remaining], sections };
}

// Category shortcuts already supply this choice. Use only a matching published
// option and leave the ordinary selector in place for older catalogues.
export function electronicsTopic(category: string, topic: string | undefined, fields: Field[]) {
  if (category !== "30" || !topic) return;
  return fields.find(field => field.id === 151 && field.options.some(o => !o.disabled && o.index === topic));
}
