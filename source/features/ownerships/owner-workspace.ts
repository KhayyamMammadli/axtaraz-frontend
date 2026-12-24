import type { Entry } from "./business-requests";
import { features, plans } from "./package-match";

export const stages = {
  new: "Yeni müraciət", contact: "Əlaqə saxlanıldı", quote: "Qiymət verildi", won: "Satıldı", lost: "İmtina edildi",
};
export type Stage = keyof typeof stages;
export type Step = { stage: Stage; at: number; note: string; amount: number; source: string };
export type Member = { email: string; rights: string[]; accepted: boolean };
export type Campaign = { name: string; cost: number; visits: number };
export type Workspace = {
  steps: Record<string, Step[]>;
  questions: string[];
  replies: Record<number, string>;
  campaigns: Campaign[];
  members: Member[];
  activeCampaign?: string;
};
export function emptyWorkspace(): Workspace {
  return { steps: {}, questions: [], replies: {}, campaigns: [], members: [] };
}
export function workspacePlan(name: string, ids?: ReadonlySet<number>) {
  const key = name.trim().toLowerCase();
  const tier = ids ? Math.max(-1, ...features.filter(f => ids.has(f.id)).map(f => f.tier)) :
    plans.findIndex(item => item.slug === (key === "biznes" ? "business" : key));
  const has = (id: number) => ids ? ids.has(id) : features.some(f => f.id === id && f.tier <= tier);
  return { has, staff: plans[tier]?.staff ?? 0 };
}

export function amountInCoins(text: string) {
  if (!/^\d{1,9}([.,]\d{1,2})?$/.test(text.trim())) return;
  return Math.round(Number(text.trim().replace(",", ".")) * 100);
}
export function money(coins: number) {
  return (coins / 100).toFixed(coins % 100 ? 2 : 0).replace(".", ",") + " ₼";
}
export const entryKey = (row: Entry) => row.id + ":" + row.version;
export function lastStep(work: Workspace, row: Entry) {
  return work.steps[entryKey(row)]?.at(-1);
}
export function recordedSale(work: Workspace, row: Entry, step: Step) {
  const key = entryKey(row);
  return { ...work, steps: { ...work.steps, [key]: [...(work.steps[key] ?? []), step] } };
}
export function customerGroups(rows: Entry[]) {
  const groups = new Map<string, Entry[]>();
  for (const row of rows) {
    // A display name alone is not an identity.
    const key = row.clientId ? "user:" + row.clientId : row.phone ? "phone:" + row.phone : "thread:" + row.id;
    const items = groups.get(key) ?? [];
    items.push(row);
    groups.set(key, items);
  }
  return [...groups.values()];
}
export function report(work: Workspace, rows: Entry[], campaign: Campaign) {
  const unique = [...new Map(rows.map(row => [entryKey(row),row])).values()];
  const leads = unique.filter(row => (lastStep(work, row)?.source ?? row.source) === campaign.name);
  const sold = leads.flatMap(row => {
    const current = lastStep(work, row);
    return current?.stage === "won" ? [current.amount] : [];
  });
  const revenue = sold.reduce((sum, amount) => sum + amount, 0);
  return { leads: leads.length, sales: sold.length, revenue,
    perLead: leads.length ? Math.round(campaign.cost / leads.length) : undefined,
    ratio: campaign.cost ? (revenue / campaign.cost).toFixed(2).replace(".", ",") : undefined };
}
export function campaignLink(url: string, name: string) {
  const target = new URL(url);
  target.search = "";
  target.hash = "";
  target.searchParams.set("utm_campaign", name);
  return target.href;
}
export function appendAnswers(text: string, questions: string[], answers: string[]) {
  const lines = questions.flatMap((question, i) => {
    const answer = answers[i]?.trim();
    return answer ? [question + " — " + answer] : [];
  });
  return [text, ...lines].join("\n");
}

// Explicitly generated, in-memory examples for an empty preview. No real customer data.
export function exampleRequests(now: number): Entry[] {
  return [
    { id: 3, version: 1, kind: "price", person: "Aysel · Nümunə", clientId: 1, date: now,
      text: "İki nəfər üçün qiymət təklifi istəyirəm.", answered: false },
    { id: 2, version: 1, kind: "call", person: "Tural · Nümunə", clientId: 2, date: now - 3600000,
      text: "Sabah saat 11-də zəng etməyinizi xahiş edirəm.", answered: false },
    { id: 1, version: 1, kind: "price", person: "Aysel · Nümunə", clientId: 1, date: now - 86400000,
      text: "Şirkətlər üçün şərtlər necədir?", answered: true, reply: "Təklifinizi hazırlayırıq." },
  ];
}
