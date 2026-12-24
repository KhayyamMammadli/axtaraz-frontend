import type { Activity, PageRef } from "./trial-page";
import type { Targets } from "./advanced-support-trial";

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const count = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const time = (value: unknown) => count(value) && Number(value) <= 8e15;
const counts = (value: unknown) => record(value) && Object.values(value).every(count);
const optionalText = (value: unknown) => value === undefined || typeof value === "string";

function targets(value?: Targets) {
  return value === undefined || (record(value) && Number.isFinite(value.response) && value.response > 0 &&
    value.resolution >= value.response && Number.isFinite(value.resolution) && value.resolution <= 720);
}

export function validProfile(value?: PageRef) {
  return value === undefined || (record(value) && typeof value.id === "string" && !!value.id &&
    typeof value.version === "string" && !!value.version && typeof value.slogan === "string");
}

// Local storage survives releases. Missing optional fields are normal, malformed
// collections must never reach rendering or a read-modify-write operation.
export function validActivity(data?: Activity) {
  if (data === undefined) return true;
  if (!record(data)) return false;
  const { articles, tickets, reviews, support, views, viewDays, contacts } = data;
  if (![data.calls, data.reveals, data.trackedVisits, data.contactVisits].every(v => v === undefined || count(v)) ||
      (data.following !== undefined && typeof data.following !== "boolean") ||
      (views !== undefined && !counts(views)) || (contacts !== undefined && !counts(contacts)) ||
      (viewDays !== undefined && !(record(viewDays) && Object.values(viewDays).every(counts)))) return false;
  if (articles !== undefined && !(Array.isArray(articles) && articles.every(a =>
    typeof a?.id === "string" && typeof a.title === "string" && typeof a.body === "string" &&
    (a.type === "post" || (a.type === "campaign" && time(a.until)))))) return false;
  if (tickets !== undefined && !(Array.isArray(tickets) && tickets.every(t =>
    typeof t?.id === "string" && ["price", "message", "callback", "support"].includes(t.kind) &&
    typeof t.text === "string" && time(t.created) && [t.phone, t.ad, t.when, t.answer].every(optionalText) &&
    (t.closed === undefined || time(t.closed))))) return false;
  if (reviews !== undefined && !(Array.isArray(reviews) && reviews.every(r =>
    count(r?.user) && r.user > 0 && count(r.stars) && r.stars >= 1 && r.stars <= 5 &&
    typeof r.text === "string" && optionalText(r.reply)))) return false;
  if (support === undefined) return true;
  return record(support) && optionalText(support.manager) && targets(support.targets) &&
    Array.isArray(support.requests) && support.requests.every(r => count(r?.id) && time(r.opened) &&
      ["general", "custom", "advice"].includes(r.topic) && typeof r.text === "string" && targets(r.targets) &&
      [r.answered, r.resolved].every(t => t === undefined || time(t)) &&
      [r.manager, r.answeredBy, r.system, r.reply, r.solution].every(optionalText));
}
