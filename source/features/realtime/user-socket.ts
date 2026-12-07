"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "@/features/auth/session";
import { messagesApi } from "@/features/messages/api";
import { reportPenalty, reportRestriction } from "./penalty";

/** Events of the `User` channel that are re-dispatched on window as `ws:{action}` (CustomEvent, detail = the event) */
export const userSocketActions = [
  "system-notification", "support-message", "support-ticket", "message-deleted", "penalty", "restricted", "notification",
] as const;
export type UserSocketAction = typeof userSocketActions[number];
export type UserSocketDetail = { action: string; [key: string]: unknown };

type Connection = { url: string; user_id: number; token: string };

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
    let closed = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;
    let attempts = 0;
    let socket: WebSocket | null = null;
    let connecting = false;

    async function connect() {
      if (closed || connecting || socket) return;
      connecting = true;
      try {
        const result = await messagesApi("/ws");
        const data = result.data as Connection | undefined;
        if (closed) return;
        if (!data?.url || !data.token) { schedule(); return; }
        const url = new URL(data.url);
        url.search = new URLSearchParams({
          userId: String(data.user_id), token: data.token, channel: "User", channelId: "0",
        }).toString();
        const current = new WebSocket(url);
        socket = current;
        current.onopen = () => {
          attempts = 0;
          setConnected(true);
          clearInterval(ping);
          ping = setInterval(() => {
            if (current.readyState === WebSocket.OPEN) current.send(JSON.stringify({ action: "ping" }));
          }, 30000);
        };
        current.onmessage = event => {
          if (typeof event.data !== "string") return;
          try {
            const detail = JSON.parse(event.data);
            if (detail && typeof detail === "object" && typeof detail.action === "string") dispatch(detail);
          } catch {
            // "Hello from server" and other plain texts
          }
        };
        current.onclose = () => {
          if (socket !== current) return;
          socket = null;
          clearInterval(ping);
          setConnected(false);
          schedule();
        };
      } catch {
        schedule();
      } finally {
        connecting = false;
      }
    }

    function schedule() {
      if (closed) return;
      clearTimeout(retry);
      retry = setTimeout(() => void connect(), Math.min(60000, 1000 * 2 ** attempts++));
    }

    // Back online: do not wait for the rest of the backoff
    const online = () => {
      if (closed || socket) return;
      attempts = 0;
      clearTimeout(retry);
      void connect();
    };

    void connect();
    window.addEventListener("online", online);
    return () => {
      closed = true;
      clearTimeout(retry);
      clearInterval(ping);
      window.removeEventListener("online", online);
      const current = socket;
      socket = null;
      current?.close();
      setConnected(false);
    };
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
