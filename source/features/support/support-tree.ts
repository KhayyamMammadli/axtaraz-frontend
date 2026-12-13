"use client";

/** Option of the support tree (panel "Mesajlar -> Support tree") */
export type SupportNode = { id: number; title: string; answer: string; children: SupportNode[] };

/** What the support bot hands to the new ticket form (sessionStorage: it survives the login modal and the redirect) */
export type SupportDraft = { subject: string; text: string };

const draftKey = "support-ticket-draft";
const maxSubject = 150;

function mapNode(value: unknown, depth: number): SupportNode | null {
  if (!value || typeof value !== "object" || depth > 20) return null;
  const item = value as Record<string, unknown>;
  const id = Number(item.id);
  const title = typeof item.title === "string" ? item.title.trim() : "";
  if (!Number.isSafeInteger(id) || id < 1 || !title) return null;
  return {
    id,
    title,
    answer: typeof item.answer === "string" ? item.answer.trim() : "",
    children: mapNodes(item.children, depth + 1),
  };
}

function mapNodes(value: unknown, depth = 0): SupportNode[] {
  return Array.isArray(value) ? value.map(item => mapNode(item, depth)).filter((item): item is SupportNode => item !== null) : [];
}

export async function loadSupportTree(signal?: AbortSignal): Promise<SupportNode[]> {
  const response = await fetch("/api/support-tree", { signal, cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof payload.message === "string" ? payload.message : "Dəstək seçimləri yüklənmədi.");
  return mapNodes(payload.data);
}

/** The picked options become the subject (last option) and the first lines of the message of the new ticket */
export function saveSupportDraft(path: SupportNode[]) {
  if (!path.length) { clearSupportDraft(); return; }
  const subject = path[path.length - 1].title.slice(0, maxSubject);
  const text = `Seçimlər: ${path.map(node => node.title).join(" → ")}\n\n`;
  try { sessionStorage.setItem(draftKey, JSON.stringify({ subject, text })); } catch { /* private mode: no draft */ }
}

export function clearSupportDraft() {
  try { sessionStorage.removeItem(draftKey); } catch { /* ignore */ }
}

/** Reads the draft once: it is removed so a later "Yeni müraciət" starts empty */
export function takeSupportDraft(): SupportDraft | null {
  try {
    const raw = sessionStorage.getItem(draftKey);
    sessionStorage.removeItem(draftKey);
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (!value || typeof value !== "object") return null;
    const { subject, text } = value as Record<string, unknown>;
    return typeof subject === "string" && typeof text === "string" ? { subject, text } : null;
  } catch {
    return null;
  }
}
