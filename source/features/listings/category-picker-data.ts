import { otherChoice } from "./catalog-additions";
import { categoryPhrases } from "@/features/search/category-intent";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { normalizeCyrillic, nearWord } from "@/features/search/search-spelling";
import type { PostingCategory } from "./category-choices";
import type { CatalogCategory } from "./catalog-tree";
import vocabulary from "./category-keywords.json";

export type { PostingCategory } from "./category-choices";

// Search hints only. Only IDs present in the editor's options can be submitted.
const keywords: Record<string, string> = vocabulary;
const synonyms: Record<string, string> = {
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
  const available = new Map<string, PostingCategory[]>();
  for (const option of options) {
    if (option.currentOnly) continue;
    const bucket = available.get(option.value) ?? [];
    bucket.push(option);
    available.set(option.value, bucket);
  }
  const groups = roots.flatMap(root => {
    const entries: PostingCategory[] = [];
    for (const node of [...root.children, root]) {
      const key = String(node.id);
      entries.push(...(available.get(key) ?? []));
      available.delete(key);
    }
    const priority = (entry: PostingCategory) => otherChoice(entry.label) ? 2 : entry.topic ? 1 : 0;
    entries.sort((a, b) => priority(a) - priority(b));
    // Keep the most familiar categories first, followed by the new shortcuts.
    const firstTopic = entries.findIndex(item => item.topic);
    if (firstTopic > 2) {
      const shortcuts = entries.filter(item => item.topic);
      entries.splice(firstTopic, shortcuts.length);
      entries.splice(2, 0, ...shortcuts);
    }
    return entries.length ? [{ id: root.id, title: root.title, entries }] : [];
  });
  for (const entries of available.values()) {
    const first = entries[0];
    groups.push({ id: Number(first.value), title: entries.length > 1 ? first.label.split(" / ")[0] : first.label, entries });
  }
  return groups;
}

export function postingIndex(options: PostingCategory[]) {
  return options.filter(option => !option.currentOnly).map(option => ({
    option, name: normalize(option.label),
    words: normalize(option.words ?? (otherChoice(option.label) ? option.label
      : [option.label, keywords[option.value], synonyms[option.value], categoryPhrases[option.value]?.join(" ")].join(" "))).split(" "),
  }));
}

export function findPostingCategories(index: ReturnType<typeof postingIndex>, query: string) {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (!terms.length) return [];
  if (terms.length === 1 && terms[0] === "diger") {
    return index.filter(({ option }) => otherChoice(option.label)).map(({ option }) => option);
  }
  return index.flatMap(({ option, name, words }) => {
    let score = 0;
    for (const term of terms) {
      if (name.includes(term)) score += 5;
      else if (words.some(word => word.startsWith(term))) score += option.topic ? 4 : 3;
      else if (words.some(word => nearWord(word, term) || nearWord(word.replace(/l[ae]r$/, ""), term))) score += 1;
      else if (!/^\d+$/.test(term)) return [];
    }
    return score ? [{ option, score: score + (option.topic ? 1 : 0) }] : [];
  }).sort((a, b) => b.score - a.score).map(entry => entry.option);
}
