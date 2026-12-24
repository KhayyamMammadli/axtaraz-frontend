import { otherLabel, postingTopics } from "./catalog-additions";

type Option = { value: string; label: string };
export type PostingCategory = Option & { currentOnly?: boolean; topic?: string; words?: string };

export function isGeneralCategory(title: string) {
  return title.trim().toLocaleLowerCase("az") === "ümumi";
}

function splitOption(option: Option) {
  const parts = option.label.split(/\s*\/\s*/);
  const title = parts.pop()!;
  return { option, parent: parts.join(" / "), general: isGeneralCategory(title) };
}

// The API accepts leaf IDs. When a branch has no named leaf, its only
// technical ID is submitted directly under the parent label.
export function postingChoices(options: Option[], current?: string): PostingCategory[] {
  const entries = options.map(splitOption);
  const named = new Set(entries.filter(entry => !entry.general).map(entry => entry.parent));
  return entries.flatMap(({ option, parent, general }): PostingCategory[] => {
    if (!general) return [option];
    if (parent && !named.has(parent)) return [{ ...option, label: parent }];
    const fallback = otherLabel(Number(option.value));
    if (fallback && parent) {
      const shortcuts = postingTopics.filter(item => String(item.id) === option.value)
        .map(item => ({ value: option.value, label: parent + " / " + item.title, topic: item.key, words: item.words }));
      return [...shortcuts, { ...option, label: parent + " / " + fallback }];
    }
    // Preserve the exact ID on edit or draft recovery without offering it for new ads.
    return option.value === current
      ? [{ ...option, label: parent || "Seçilmiş kateqoriya", currentOnly: true }]
      : [];
  });
}

// Searching a branch uses the parent ID so legacy listings remain in scope.
// A bookmarked leaf retains its exact scope until the visitor changes it.
export function searchChoices(roots: Option[], leaves: Option[], current?: string): Option[] {
  const entries = leaves.map(splitOption);
  const legacy = entries.find(entry => entry.general && entry.option.value === current);
  const choices = new Map<string, Option>();
  for (const root of roots) {
    if (root.label !== legacy?.parent || otherLabel(Number(current))) choices.set(root.value, root);
  }
  for (const { option, parent, general } of entries) {
    const fallback = general && otherLabel(Number(option.value));
    if (fallback) choices.set(option.value, { ...option, label: fallback });
    else if (!general) choices.set(option.value, option);
    else if (option.value === current || (parent && !roots.some(root => root.label === parent))) {
      choices.set(option.value, { ...option, label: parent || "Seçilmiş kateqoriya" });
    }
  }
  return [...choices.values()];
}
