"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** Flood penalty of the chat server: sending is paused until `until` (milliseconds) */
export type FloodPenalty = { kind: string; level: number; seconds: number; until: number };
/** Messaging blocked by a moderator; `until` is null when no end date is set */
export type Restriction = { reason: string; until: number | null };

type State = { penalty: FloodPenalty | null; restriction: Restriction | null };

const initial: State = { penalty: null, restriction: null };
let state = initial;
const listeners = new Set<() => void>();

function update(next: State) {
  state = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Unix seconds, unix milliseconds or a date string -> milliseconds */
export function toMillis(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value < 1e11 ? value * 1000 : value;
  if (typeof value !== "string" || !value.trim()) return null;
  const text = value.trim();
  if (/^\d+(\.\d+)?$/.test(text)) return toMillis(Number(text));
  const parsed = Date.parse(/^\d{4}-\d{2}-\d{2} \d/.test(text) ? text.replace(" ", "T") : text);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Accepts `{kind, level, seconds, until}` of a 429 response or of the `penalty` websocket event */
export function reportPenalty(value: unknown) {
  if (!value || typeof value !== "object") return;
  const item = value as Record<string, unknown>;
  const seconds = Number(item.seconds);
  const total = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  const now = Date.now();
  let until = toMillis(item.until) ?? (total ? now + total : null);
  if (!until) return;
  // The server clock may differ from this device: a penalty never lasts longer than its own length.
  if (total && until - now > total) until = now + total;
  if (until <= now) return;
  update({
    ...state,
    penalty: {
      kind: typeof item.kind === "string" ? item.kind : "text",
      level: Number.isFinite(Number(item.level)) ? Number(item.level) : 1,
      seconds: total / 1000,
      until,
    },
  });
}

export function clearPenalty() {
  if (state.penalty) update({ ...state, penalty: null });
}

/** Accepts `{reason, until}` of a 403 response or of the `restricted` websocket event */
export function reportRestriction(value: unknown) {
  if (!value || typeof value !== "object") return;
  const item = value as Record<string, unknown>;
  const until = toMillis(item.until);
  if (until !== null && until <= Date.now()) return;
  update({ ...state, restriction: { reason: typeof item.reason === "string" ? item.reason.trim() : "", until } });
}

export function clearRestriction() {
  if (state.restriction) update({ ...state, restriction: null });
}

/** Seconds left of the flood penalty, 0 when sending is allowed */
export function usePenaltySeconds() {
  const { penalty } = useSyncExternalStore(subscribe, () => state, () => initial);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!penalty) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= penalty.until) clearPenalty();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [penalty]);
  if (!penalty) return 0;
  return Math.max(0, Math.ceil((penalty.until - (now || Date.now())) / 1000));
}

export function useRestriction() {
  const { restriction } = useSyncExternalStore(subscribe, () => state, () => initial);
  useEffect(() => {
    if (!restriction?.until) return;
    const timer = setTimeout(clearRestriction, Math.min(Math.max(0, restriction.until - Date.now()), 2147483647));
    return () => clearTimeout(timer);
  }, [restriction]);
  return restriction;
}

/** 95 -> "1:35", 3700 -> "1:01:40" */
export function formatCountdown(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
