import type { Listing } from "./data";

// Optional attributes of the category form (panel: form element -> form group -> category). Their key names start with
// "attr_"; the rest is the ID of the site's own search filter, "__<category>" separates different option lists.
const PREFIX = "attr_";

export function attributeId(code?: string | null) {
  return code?.startsWith(PREFIX) ? code.slice(PREFIX.length).split("__")[0] : undefined;
}

type PublishedField = { title?: string | null; key_name?: string | null; type?: string | null; value?: unknown };

/** "Label: value unit", the notation the search filters read. The unit of a number is a part of its title: "Kamera, MP" */
export function attributeLine({ title, key_name, type, value }: PublishedField) {
  if (!title || !attributeId(key_name) || (typeof value !== "string" && typeof value !== "number")) return;
  const [, label = title, unit = ""] = type === "field" ? title.match(/^(.+), ([^,]+)$/) ?? [] : [];
  const space = unit && attributeId(key_name) !== "tire_profile" ? " " : "";
  return `${label}: ${value}${space}${unit}`;
}

/** The ad as the filters read it: the description with the answers of the form under it. Never shown to visitors. */
export function withFieldLines<T extends Pick<Listing, "description" | "fieldLines">>(item: T): T {
  return item.fieldLines ? { ...item, description: [item.description, item.fieldLines].filter(Boolean).join("\n") } : item;
}
