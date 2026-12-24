export const subdomainPattern = /^[a-z0-9]{5,30}$/;
// 100 gallery photos (the largest package) + the logo + the cover; the real gallery limit is the package feature
export const maxBusinessTraceFiles = 102;

export const businessMenuLabels = {
  about: "Haqqımızda",
  blog: "Bloqlar",
  products: "Elanlar",
  gallery: "Qalereya",
} as const;

// The API currently exposes these four IDs; unknown IDs retain the standard profile layout.
export const templates = {
  default: { title: "Standart", layout: "standard", tabs: ["products", "blog", "about", "gallery"] },
  template2: { title: "Vitrin", layout: "storefront", tabs: ["products", "gallery", "blog", "about"] },
  template3: { title: "Təqdimat", layout: "story", tabs: ["about", "blog", "products", "gallery"] },
  template4: { title: "Qalereya", layout: "portfolio", tabs: ["gallery", "products", "about", "blog"] },
} as const;

export function profileTemplate(value?: string | null) {
  return value && Object.hasOwn(templates, value) ? templates[value as keyof typeof templates] : templates.default;
}

// The public navigation stays stable across cover layouts. Generic businesses have a dedicated inventory tab.
const profileOrder = ["home", "inventory", "catalog", "membership", "schedule", "trainers", "events", "team", "about", "portfolio", "gallery", "discounts", "ratings", "contact", "posts", "branches", "statistics"];

export function orderedSections<T extends { id: string }>(items: T[]) {
  const rank = (id: string) => id.startsWith("catalog-") ? profileOrder.indexOf("catalog") : profileOrder.includes(id) ? profileOrder.indexOf(id) : profileOrder.length;
  return items.filter(item => item.id !== "offers").sort((a, b) => rank(a.id) - rank(b.id));
}
