export type HelpTopic = "advice" | "custom" | "general";
export type HelpRequest = {
  id: number;
  topic: HelpTopic;
  text: string;
  opened: number;
  critical?: boolean;
  priority?: number;
  system?: string;
  targets?: Targets;
  reply?: string;
  solution?: string;
  answeredBy?: string;
  manager?: string;
  answered?: number;
  resolved?: number;
};
export type HelpAction = "assign" | "answer" | "resolve";
export function updateHelp(row: HelpRequest, action: HelpAction, now: number): HelpRequest {
  if (row.resolved !== undefined || now < (row.answered ?? row.opened)) return row;
  if (action === "assign" && !row.manager) return { ...row, manager: "Sınaq meneceri" };
  if (action === "answer" && row.answered === undefined) return { ...row, answered: now };
  if (action === "resolve" && row.answered !== undefined) return { ...row, resolved: now };
  return row;
}

export type Targets = { response: number; resolution: number };
export function validTargets(response: number, resolution: number) {
  return (
    Number.isInteger(response) &&
    response > 0 &&
    Number.isInteger(resolution) &&
    resolution >= response &&
    resolution <= 720
  );
}

export function deadline(
  start: number,
  hours: number,
  completed: number | undefined,
  now: number,
  workHours = false,
) {
  const due = workHours ? workDue(start, hours) : start + hours * 3600000;
  const state =
    completed === undefined
      ? now > due
        ? "Vaxt keçib"
        : "Gözlənilir"
      : completed > due
        ? "Gecikib"
        : "Vaxtında";
  return { due, state };
}

export type SupportTrial = { requests: HelpRequest[]; targets?: Targets; manager?: string };
export type SupportEvent =
  | { type: "create"; topic: HelpTopic; text: string; critical: boolean; system?: string }
  | { type: "manager"; name: string }
  | { type: "targets"; targets: Targets }
  | { type: "reply" | "resolve"; id: number; text: string }
  | { type: "clear" };

type Access = (id: number) => boolean;
const hour = 3600000;

// Trial calendar is Monday–Friday 09:00–18:00 in Baku. Public holidays require the server calendar.
export function workDue(start: number, hours: number) {
  if (!Number.isSafeInteger(start) || Math.abs(start) > 8e15 || !(hours > 0 && hours <= 720)) return 0;
  let at = start + 4 * hour,
    left = hours * hour;
  while (left > 0) {
    const day = Math.floor(at / 86400000) * 86400000;
    const weekday = new Date(day).getUTCDay();
    if (weekday > 0 && weekday < 6) {
      at = Math.max(at, day + 9 * hour);
      const used = Math.max(0, Math.min(left, day + 18 * hour - at));
      left -= used;
      at += used;
    }
    if (left > 0) at = day + 86400000;
  }
  return at - 4 * hour;
}

export function supportOrder(a: HelpRequest, b: HelpRequest) {
  const stage = (x: HelpRequest) => (x.resolved != null ? 2 : x.answered != null ? 1 : 0);
  return (
    stage(a) - stage(b) ||
    Number(!!b.critical) - Number(!!a.critical) ||
    (b.priority ?? 0) - (a.priority ?? 0) ||
    a.opened - b.opened ||
    a.id - b.id
  );
}

export function supportChange(
  state: SupportTrial,
  event: SupportEvent,
  has: Access,
  now: number,
): SupportTrial | undefined {
  if (!has(19)) return;
  const { requests } = state;
  switch (event.type) {
    case "create": {
      const text = event.text.trim();
      const { topic } = event;
      if (!text || text.length > 800 || !["advice", "custom", "general"].includes(topic)) return;
      if (topic === "advice" && !has(74)) return;
      const system = topic === "custom" ? event.system?.trim() : undefined;
      if (topic === "custom" && (!has(79) || !system || system.length > 100)) return;
      const critical = topic !== "advice" && event.critical;
      const priority = has(81) ? 4 : has(74) ? 3 : has(59) ? 2 : has(58) ? 1 : 0;
      const targets = has(81)
        ? (state.targets ?? (critical ? { response: 0.5, resolution: 4 } : { response: 1, resolution: 8 }))
        : undefined;
      const item: HelpRequest = {
        id: requests.reduce((id, r) => Math.max(id, r.id), 0) + 1,
        opened: now,
        text,
        topic,
        system,
        critical,
        priority,
        targets,
        manager: has(80) ? state.manager : undefined,
      };
      return { ...state, requests: [item, ...requests] };
    }
    case "targets": {
      if (!has(81) || !validTargets(event.targets.response, event.targets.resolution)) return;
      return { ...state, targets: event.targets };
    }
    case "manager": {
      const name = event.name.trim();
      if (!has(80) || !name || name.length > 60 || name === state.manager) return;
      return {
        ...state,
        manager: name,
        requests: requests.map((r) => (r.resolved == null ? { ...r, manager: name } : r)),
      };
    }
    case "reply":
    case "resolve": {
      const item = requests.find((r) => r.id === event.id);
      const text = event.text.trim();
      if (!item || !text || text.length > 800 || (has(80) && !item.manager)) return;
      const next = updateHelp(item, event.type === "reply" ? "answer" : "resolve", now);
      if (item === next) return;
      const change = event.type === "reply" ? { reply: text, answeredBy: item.manager } : { solution: text };
      return { ...state, requests: requests.map((r) => (r === item ? { ...next, ...change } : r)) };
    }
    case "clear":
      return { ...state, requests: [] };
  }
}
