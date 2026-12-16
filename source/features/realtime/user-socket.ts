"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "@/features/auth/session";
import { connectMessageSocket } from "./message-socket";
import { reportPenalty, reportRestriction } from "./penalty";

/** Events of the `User` channel that are re-dispatched on window as `ws:{action}` (CustomEvent, detail = the event) */
export const userSocketActions = [
  "system-notification", "support-message", "support-ticket", "message-deleted", "penalty", "restricted", "notification",
] as const;
export type UserSocketAction = typeof userSocketActions[number];
export type UserSocketDetail = { action: string; [key: string]: unknown };

let connected = false;
const listeners = new Set<() => void>();

function setConnected(value: boolean) {
  if (connected === value) return;
  connected = value;
  listeners.forEach(listener => listener());
  window.dispatchEvent(new Event("user-socket-status"));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** True while the app-wide socket is open: polling loops then only run as a slow fallback */
export function userSocketConnected() {
  return connected;
}

export function useUserSocketConnected() {
  return useSyncExternalStore(subscribe, () => connected, () => false);
}

function dispatch(detail: UserSocketDetail) {
  if (detail.action === "penalty") reportPenalty(detail);
  else if (detail.action === "restricted") reportRestriction(detail);
  // A chat message for a discussion that is not open in this tab: the unread counter picks it up at once
  else if (detail.action === "notification" || detail.action === "message" || detail.action === "chat-deleted") {
    window.dispatchEvent(new Event("messages-updated"));
  }
  if ((userSocketActions as readonly string[]).includes(detail.action)) {
    window.dispatchEvent(new CustomEvent(`ws:${detail.action}`, { detail }));
  }
}

/**
 * The single app-wide websocket of the signed-in customer (message-server.axtar.az, channel `User`): it receives every
 * event of the user. Mounted once (RealtimeBridge in app/layout.tsx); reconnects with backoff. The discussion
 * sockets (useChatSocket, channel ChatMeta) stay as they are.
 */
export function useUserSocket() {
  const { customer } = useSession();
  const userId = customer?.id;

  useEffect(() => {
    if (!userId) return;
    return connectMessageSocket({
      userId, channel: { kind: "User", id: 0 }, onEvent: dispatch, onStatus: setConnected,
    }).close;
  }, [userId]);
}

/** Subscribes to one re-dispatched event of the user socket */
export function useUserSocketEvent(action: UserSocketAction, handler: (detail: UserSocketDetail) => void) {
  const latest = useRef(handler);
  useEffect(() => { latest.current = handler; }, [handler]);
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail : null;
      if (detail && typeof detail === "object") latest.current(detail as UserSocketDetail);
    };
    window.addEventListener(`ws:${action}`, listener);
    return () => window.removeEventListener(`ws:${action}`, listener);
  }, [action]);
}
