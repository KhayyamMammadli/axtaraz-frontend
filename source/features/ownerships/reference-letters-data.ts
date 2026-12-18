type Letter = {
  id: number;
  issuer: string;
  issuedAt: string;
  project: string;
  projectId?: number;
  url: string;
  pdf: boolean;
};

export function isLetterDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return time <= Date.now() && new Date(time).toISOString().slice(0, 10) === value;
}

function label(value: unknown, limit: number) {
  if (typeof value !== "string") return;
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length && text.length <= limit && !/[<>]/.test(text)) return text;
}

function attachment(value: unknown) {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return;
    if (/\.(pdf|jpe?g|png|webp)$/i.test(url.pathname)) {
      return { url: url.href, pdf: /\.pdf$/i.test(url.pathname) };
    }
  } catch {
    return;
  }
}

// The API must also restrict access to the underlying files. Approval is not proof of authenticity.
export function publicLetters(businessId: number, letters: unknown): Letter[] {
  if (!Number.isSafeInteger(businessId) || businessId < 1 || !Array.isArray(letters)) return [];
  const result = new Map<number, Letter>();
  for (const row of letters) {
    if (row?.ownership_id !== businessId || row.status !== "published" || row.approved !== true
      || row.consent !== true || !Number.isSafeInteger(row.id) || row.id < 1 || result.has(row.id)
      || !isLetterDate(row.issued_at)) continue;
    const issuer = label(row.issuer, 120);
    const project = label(row.project, 200);
    const file = attachment(row.url);
    if (issuer && project && file) {
      const projectId = Number.isSafeInteger(row.project_id) && row.project_id > 0 ? row.project_id : undefined;
      result.set(row.id, { id: row.id, issuer, issuedAt: row.issued_at, project, projectId, ...file });
    }
  }
  return Array.from(result.values()).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

export const letterFileLimit = 10 * 1024 * 1024;

export function letterFileType(bytes: Uint8Array) {
  const starts = (...signature: number[]) => signature.every((value, index) => bytes[index] === value);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10)) return "image/png";
  if (starts(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
}
