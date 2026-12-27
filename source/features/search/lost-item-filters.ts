import type { Listing } from "@/features/listings/data";

type LostField = {
  id: string;
  label: string;
  choices: Record<string, [label: string, evidence: RegExp]>;
};

// Category 116 has no structured search facets. Include explicitly named contents
// (e.g. a passport inside a wallet), without treating a contact number as a lost phone.
const fields: LostField[] = [
  {
    id: "lost_kind", label: "Əşya növü",
    choices: {
      documents: ["Sənəd", /\b(?:sened(?:ler|im|lerim|i)?|pasport(?:um|u)?|vesiqe(?:si|m|leri)?)\b/],
      wallet: ["Pul kisəsi", /\b(?:pul kisesi\w*|cuzdan(?:im|i)?|portmone)\b/],
      bag: ["Çanta", /\b(?:canta(?:si|m|ni|lar)?|ryukzak\w*)\b/],
      cards: ["Bank kartı", /\b(?:bank|kredit|debet|maas) kart(?:i|im|lari|larim)?\b/],
      keys: ["Açar", /\bacar(?:im|i|lar|lari|larim)?\b/],
      jewellery: ["Zinət əşyası", /\b(?:uzuk|uzuyum|sirga|boyunbagi|qolbaq|zinet esyasi)\b/],
      glasses: ["Eynək", /\b(?:eynek|eyneyim|eyneyi)\b/],
      electronics: ["Elektronika", /\b(?:noutbuk|planset|iphone|smartfon|qulaqciq|telefon(?:um|u)? (?:itib|itdi|tapildi|itirdim))\b/],
    },
  },
  {
    id: "lost_place", label: "Yer növü",
    choices: {
      metro: ["Metro və ətrafı", /\bmetro(?:su|sunda|da|nun|sunun|stansiya\w*)?\b/],
      park: ["Park və bulvar", /\b(?:park|bulvar)(?:i|da|inda|in|inin)?\b/],
      taxi: ["Taksi", /\btaksi(?:de|den|ye|nin)?\b/],
      bus: ["Avtobus", /\bavtobus(?:da|dan|u|unda)?\b/],
      airport: ["Hava limanı", /\b(?:hava limani|aeroport)(?:nda|da|nin|un)?\b/],
    },
  },
  {
    id: "lost_reward", label: "Mükafat",
    // Use text only for older records without a verified flag.
    choices: {
      none: ["Mükafat yoxdur", /\bmukafat (?:yox(?:dur)?|verilmir|verilmeyecek|nez[e]rde tutulmayib)\b/],
      unknown: ["Bildirilməyib", /^(?!.*\bmukafat (?:yox(?:dur)?|verilmir|verilmeyecek|nezerde tutulmayib|verilecek|verilir|verecem|vereceyem|teklif edilir|var)\b)/],
      offered: ["Mükafat təklif edilir", /\bmukafat (?:verilecek|verilir|verecem|vereceyem|teklif edilir|var)\b/],
    },
  },
];

export const lostItemFields = fields.map(({ id, label, choices }) => ({
  id, label,
  options: Object.fromEntries(Object.entries(choices).map(([value, [name]]) => [value, name])),
}));

export function matchesLostItem(item: Pick<Listing, "title" | "description" | "rewardEnabled">, attrs: Record<string, string[]>): boolean {
  const text = `${item.title} ${item.description ?? ""}`.normalize("NFKD").replace(/\p{M}/gu, "")
    .toLowerCase().replace(/ı/g, "i").replace(/ə/g, "e").replace(/\s+/g, " ");
  return fields.every(({ id, label, choices }) => {
    const selected = attrs[id];
    if (id === "lost_reward" && selected?.length && item.rewardEnabled !== undefined) {
      return selected.includes(item.rewardEnabled === true ? "offered" : item.rewardEnabled === false ? "none" : "unknown");
    }
    if (id !== "lost_reward" && selected?.length) {
      const declared = item.description?.split("\n").find(line => line.trim().startsWith(label + ": "));
      const exact = declared && Object.keys(choices).find(key => label + ": " + choices[key][0] === declared.trim());
      if (exact) return selected.includes(exact);
    }
    return !selected?.length || selected.some(value => choices[value]?.[1]?.test(text));
  });
}
