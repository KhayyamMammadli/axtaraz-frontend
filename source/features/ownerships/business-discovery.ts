import type { ExtraRow } from "./business-form";

export function questionIssue(rows: Pick<ExtraRow, "title" | "detail">[]) {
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
