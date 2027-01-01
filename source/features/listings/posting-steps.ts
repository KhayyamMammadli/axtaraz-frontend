import { electronicsDetails, electronicsLayout } from "./electronics-posting";
import type { ListingFieldOption as Field } from "./edit-api";
import type { ListingEditorValues } from "./listing-editor-draft";
import { fieldText, suggestedTitle } from "./posting-fields";

const titleCategories = new Set(["65", "66", "76", "111", "119", "166"]);

// Derive, never persist, an automatic title. A saved or typed title always wins.
export function withPostingTitle(editor: ListingEditorValues, editing: boolean) {
  const { category, title } = editor.draft.data;
  if (editing || title || editor.variant !== "offer" || !titleCategories.has(category)) return editor;
  const read = (id: number) => fieldText(editor, editor.fieldOptions.find(f => f.id === id));
  let name = "";
  switch (category) {
    case "66":
      if (read(35) && read(46)) name = [read(35), read(46)].join(" ");
      break;
    case "111":
      if (read(96) && read(65)) name = [read(96), read(65)].join(", ");
      break;
    case "119":
      if (read(46) && read(107)) name = [read(46), read(107)].join(", ");
      break;
    default:
      name = suggestedTitle(editor, "");
  }
  return name && name.length <= 100 ? { ...editor, listingTitle: name } : editor;
}

const combinations = [
  {
    category: "66", parent: 45, label: "Dinamik və sabvuferlər", ids: [46, 47],
    choices: [["Dinamik", "Bluetooth"], ["Dinamik", "Simli"], ["Sabvufer", "Simli"], ["Sabvufer", "Simsiz"]],
  },
  {
    category: "66", parent: 45, label: "Qulaqlıqlar", ids: [46, 47],
    choices: [["Qulaqlıq", "Bluetooth"], ["Qulaqlıq", "Simli"], ["Qulaqlıq", "Simsiz"]],
  },
  {
    category: "119", parent: 108, label: "Beton işləri üçün avadanlıq", ids: [46, 107],
    choices: [["Betonqarışdıran", "Elektrikli"], ["Betonqarışdıran", "Dizel"], ["Beton vibratoru", "Dərinlik tipli"]],
  },
];

// A shortcut fills both real fields. Custom answers and changed API schemas
// always keep the two independent controls.
export function postingCombination(editor: ListingEditorValues, visible: Field[]) {
  const spec = combinations.find(item => item.category === editor.draft.data.category &&
    fieldText(editor, visible.find(f => f.id === item.parent)) === item.label);
  if (!spec) return;
  const [first, second] = spec.ids.map(id => visible.find(f => f.id === id));
  if (!first || !second || ![first, second].every((f, n) => f.required && f.type === "field" &&
    !f.options.length && spec.choices.every(pair => !f.max || pair[n].length <= f.max))) return;
  const a = editor.valueForField(first), b = editor.valueForField(second);
  const selected = spec.choices.findIndex(([x, y]) => x === a && y === b);
  return { first, second, choices: spec.choices, selected, custom: Boolean(a || b) && selected < 0 };
}

const detailGroups: Record<string, { title: string; ids: number[] }[]> = {
  "83": [
    { title: "Ölçülər və tikinti", ids: [365, 366, 367, 368, 349, 358] },
    { title: "Sənəd və satış şərtləri", ids: [369, 156, 348] },
  ],
  "111": [{ title: "Material və rəng", ids: [163, 410, 209, 210] }],
  "166": [{ title: "İş şəraiti və dil bilikləri", ids: [494, 495, 216, 217] }],
};

export function postingDetailGroups(category: string, extra: Field[]) {
  const layout = electronicsLayout(category);
  if (layout) return electronicsDetails(layout, extra);
  const groups = detailGroups[category] ?? [];
  if (extra.length < 6) return { basic: extra, sections: [] };
  const remaining = new Set(extra);
  const sections = groups.map(({ title, ids }) => {
    const fields = extra.filter(f => !f.required && ids.includes(f.id) && remaining.delete(f));
    return { title, fields };
  }).filter(group => group.fields.length);
  return { basic: [...remaining], sections };
}
