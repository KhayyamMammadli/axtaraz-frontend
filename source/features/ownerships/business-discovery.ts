import type { ExtraRow, FormData } from "./business-form";
import { features, plans } from "./package-match";

// These fields are local drafts. The selected tier only controls the preview.
export function discoveryFeatures(plan: string | null | undefined, ids?: ReadonlySet<number>) {
  const key = plan?.trim().toLowerCase();
  const tier = plans.findIndex(item => item.slug === (key === "biznes" ? "business" : key));
  const has = (id: number) => ids ? ids.has(id) : features.some(item => item.id === id && tier >= item.tier);
  return { faq: has(26), search: has(65) };
}

export function questionIssue(rows: ExtraRow[]) {
  const seen = new Set<string>();
  for (const [index, row] of rows.entries()) {
    const question = row.title.trim().replace(/\s+/g, " ").replace(/\s*\?+$/, "").toLocaleLowerCase("az");
    if (!question || !row.detail.trim()) {
      return { index, field: question ? "answer" : "question", message: "Sualı və cavabı tamamlayın və ya sətri silin." };
    }
    if (seen.has(question)) return { index, field: "question", message: "Bu sual artıq var. Sualı dəyişin və ya silin." };
    seen.add(question);
  }
}

function plainText(text: string) {
  return text.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
}

export function searchSnippet(data: Pick<FormData, "name" | "slogan" | "about" | "searchTitle" | "searchDescription">) {
  return {
    title: plainText(data.searchTitle) || plainText(data.name) || "Biznesin adı",
    description: plainText(data.searchDescription) || plainText(data.slogan) || plainText(data.about) || "Biznesiniz haqqında qısa məlumat",
  };
}
