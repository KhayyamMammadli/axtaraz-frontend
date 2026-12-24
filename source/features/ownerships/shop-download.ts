import type { ReportRow } from "./shop-trial";

export function download(bytes: Uint8Array, filename: string) {
  const type = filename.endsWith(".pdf") ? "application/pdf" :
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function excelReport(rows: ReportRow[]) {
  const { workbook } = await import("./shop-excel");
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  download(workbook([["Tarix", "Xidmət və ya məhsul", "Sifariş", "Vəziyyət", "Gəlir (AZN)", "Filial"],
    ...rows.map(r => [r.date, r.name, r.label, r.status, r.amount / 100, r.branch || ""]),
    ["", "Sınaq · Yekun", "", "", total / 100, ""]]), "sinaq-hesabati.xlsx");
}
