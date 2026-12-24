import type { Portfolio } from "./portfolio";

export type Work = { client: string; title: string; description: string; duration: string; result: string; id?: number; consent?: boolean; image?: string };
export const limits = { client: 120, title: 160, description: 1200, duration: 64, result: 500 };
export const emptyWork: Work = { client: "", title: "", description: "", duration: "", result: "" };

export function validWork(row: Work) {
  return row?.consent !== false && Boolean(row?.client?.trim() && row.title.trim() && row.description.trim())
    && (Object.keys(limits) as (keyof typeof limits)[]).every(key => row[key].length <= limits[key] && !/[<>]/.test(row[key]));
}

export function readWorks(value: unknown): Work[] | undefined {
  if (!Array.isArray(value)) return;
  return value.flatMap(item => {
    if (!item || typeof item !== "object") return [];
    const row = { ...emptyWork };
    for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
      if (typeof item[key] !== "string") return [];
      row[key] = item[key].trim();
    }
    if (typeof item.image === "string") row.image = item.image;
    if (typeof item.consent === "boolean") row.consent = item.consent;
    if (Number.isSafeInteger(item.id) && item.id > 0) row.id = item.id;
    return validWork(row) ? [row] : [];
  });
}

export function editableWorks(base: Portfolio): Work[] {
  return base.projects.map(project => ({
    id: project.id, client: base.clients.find(item => item.id === project.clientId)?.name ?? "",
    title: project.title, description: project.description, duration: project.duration ?? "", result: project.result ?? "",
  }));
}

// Keep approved logos and source URLs on the trusted side of the preview boundary.
export function previewWorks(base: Portfolio, draft?: Work[], gallery?: ReadonlyMap<string,string>): Portfolio {
  if (!draft) return base;
  const clients = [...base.clients];
  const projects: Portfolio["projects"] = [];
  const seen = new Set<number>();
  for (const [index, row] of draft.entries()) {
    if (!validWork(row)) continue;
    const original = base.projects.find(project => project.id === row.id);
    if (row.id && (!original || seen.has(row.id))) continue;
    if (row.id) seen.add(row.id);
    let client = clients.find(item => item.name === row.client.trim());
    if (!client) {
      client = { id: -index - 1, name: row.client.trim() };
      clients.push(client);
    }
    const image = row.image && gallery?.get(row.image);
    projects.push({ id: original?.id ?? -index - 1, clientId: client.id, title: row.title.trim(),
      description: row.description.trim(), duration: row.duration.trim(), result: row.result.trim(), ...(image ? {image} : {}),
      source: original?.clientId === client.id ? original.source : undefined });
  }
  return { ...base, clients, projects };
}
