import { categoryPhrases } from "@/features/search/category-intent";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { normalizeCyrillic, nearWord } from "@/features/search/search-spelling";
import type { CatalogCategory } from "./catalog-tree";
import vocabulary from "./category-keywords.json";

export type PostingCategory = { value: string; label: string };

// Search hints only. Only IDs present in the editor's options can be submitted.
const keywords: Record<string, string> = vocabulary;
const synonyms: Record<string, string> = {
  30: "telefon qabı kabro telefon aksesuarı adapter powerbank qoruyucu şüşə",
  57: "maşın minik avtomobil toyota prius bmw mercedes kia hyundai lada",
  65: "telefon mobil smartfon iphone ayfon samsung galaxy xiaomi redmi huawei nokia",
  66: "jbl flip airpods qulaqlıq kolonka",
  69: "laptop notebook notbuk macbook ultrabuk asus lenovo",
  70: "playstation ps5 xbox",
  77: "sistem bloku monoblok pc",
  79: "ev kirayə yeni tikili köhnə tikili mənzil",
  80: "villa bağ evi həyət evi",
  117: "paltaryuyan maşın soyuducu kondisioner",
  165: "iş vakansiya",
};

const normalize = (text: string) => normalizeCatalogText(normalizeCyrillic(text)).replace(/[^a-z0-9]+/g, " ").trim();

export function postingGroups(options: PostingCategory[], roots: CatalogCategory[]) {
  const available = new Map(options.map(o => [o.value, o]));
  const groups = roots.flatMap(root => {
    const entries: PostingCategory[] = [];
    for (const node of [...root.children, root]) {
      const key = String(node.id);
      const option = available.get(key);
      if (!option) continue;
      entries.push(option);
      available.delete(key);
    }
    return entries.length ? [{ id: root.id, title: root.title, entries }] : [];
  });
  for (const option of available.values()) groups.push({ id: Number(option.value), title: option.label, entries: [option] });
  return groups;
}

export function postingIndex(options: PostingCategory[]) {
  return options.map(option => ({
    option, name: normalize(option.label),
    words: normalize([option.label, keywords[option.value], synonyms[option.value], categoryPhrases[option.value]?.join(" ")].join(" ")).split(" "),
  }));
}

export function findPostingCategories(index: ReturnType<typeof postingIndex>, query: string) {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (!terms.length) return [];
  return index.flatMap(({ option, name, words }) => {
    let score = 0;
    for (const term of terms) {
      if (name.includes(term)) score += 5;
      else if (words.some(word => word.startsWith(term))) score += 3;
      else if (words.some(word => nearWord(word, term) || nearWord(word.replace(/l[ae]r$/, ""), term))) score += 1;
      else if (!/^\d+$/.test(term)) return [];
    }
    return score ? [{ option, score }] : [];
  }).sort((a, b) => b.score - a.score).map(entry => entry.option);
}
