import { pictureAddress, webAddress } from "../web-address";
export type PortfolioFields = {
  portfolio_clients?: unknown;
  portfolio_projects?: unknown;
  reference_letters?: unknown;
};

type Client = { id: number; name: string; logo?: string };
type Project = {
  id: number;
  clientId: number;
  title: string;
  description: string;
  duration?: string;
  result?: string;
  source?: string;
  image?: string;
};
export type Portfolio = { clients: Client[]; projects: Project[]; clientSource?: string };

function plain(value: unknown, max: number) {
  if (typeof value !== "string") return;
  const text = value.replace(/\s+/g, " ").trim();
  return text && text.length <= max && !/[<>]/.test(text) ? text : undefined;
}

function secureLink(value: unknown) {
  const url = webAddress(value);
  return url?.protocol === "https:" ? url.href : undefined;
}

function publishedRows(owner: number, rows: unknown) {
  if (!Number.isSafeInteger(owner) || owner < 1 || !Array.isArray(rows)) return [];
  return rows.filter(row => row?.ownership_id === owner && row.status === "published" && row.consent === true
    && Number.isSafeInteger(row.id) && row.id > 0);
}

export function publicPortfolio({ id, portfolio_clients, portfolio_projects }: PortfolioFields & { id: number }): Portfolio {
  const clients = new Map<number, Client>();
  for (const row of publishedRows(id, portfolio_clients)) {
    const name = plain(row.name, 120);
    if (name && !clients.has(row.id)) clients.set(row.id, { id: row.id, name, logo: secureLink(row.logo_url) });
  }
  const projects = new Map<number, Project>();
  for (const row of publishedRows(id, portfolio_projects)) {
    const title = plain(row.title, 160);
    const description = plain(row.description, 1200);
    if (!title || !description || projects.has(row.id) || !clients.has(row.client_id)) continue;
    projects.set(row.id, {
      id: row.id, clientId: row.client_id, title, description,
      duration: plain(row.duration, 64), result: plain(row.result, 500), source: secureLink(row.source_url), image: pictureAddress(row.image_url),
    });
  }
  return { clients: [...clients.values()], projects: [...projects.values()] };
}
