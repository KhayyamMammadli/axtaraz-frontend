"use client";

import { useCallback, useEffect, useRef } from "react";
import { messagesApi } from "./api";

/** Events of the chat websocket server (message-server.axtar.az, channel ChatMeta) */
export type ChatSocketEvent = {
  action?: string;
  first_name?: string;
  last_name?: string;
  user_id?: number;
  meta_id?: number;
  [key: string]: unknown;
};

type Connection = { url: string; user_id: number; token: string; channel: string };

/**
 * Connects to the discussion channel of the chat websocket (legacy public/js/websocket.js of axtar.az)
 * and reconnects when the connection drops. Returns a sender for actions such as WritingUser.
 */
export function useChatSocket(metaId: number | null, onEvent: (event: ChatSocketEvent) => void) {
  const socketRef = useRef<WebSocket | null>(null);
  const handler = useRef(onEvent);
  useEffect(() => { handler.current = onEvent; }, [onEvent]);

  useEffect(() => {
    if (!metaId) return;
    let closed = false;
    let retry: ReturnType<typeof setTimeout>;
    let attempts = 0;

    async function connect() {
      if (closed) return;
      try {
        const result = await messagesApi("/ws");
        const data = result.data as Connection | undefined;
        if (closed || !data?.url || !data.token) return;
        const url = new URL(data.url);
        url.search = new URLSearchParams({
          userId: String(data.user_id), token: data.token, channelId: String(metaId), channel: data.channel || "ChatMeta",
        }).toString();
        const socket = new WebSocket(url);
        socketRef.current = socket;
        socket.onopen = () => { attempts = 0; };
        socket.onmessage = event => {
          if (typeof event.data !== "string") return;
          try {
            const detail = JSON.parse(event.data);
            if (detail && typeof detail === "object" && typeof detail.action === "string") handler.current(detail);
          } catch {
            // "Hello from server" and other plain texts
          }
        };
        socket.onclose = () => {
          if (socketRef.current === socket) socketRef.current = null;
          schedule();
        };
      } catch {
        schedule();
      }
    }

    function schedule() {
      if (closed) return;
      clearTimeout(retry);
      retry = setTimeout(() => void connect(), Math.min(30000, 1000 * 2 ** attempts++));
    }

    void connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      const socket = socketRef.current;
      socketRef.current = null;
      socket?.close();
    };
  }, [metaId]);

  return useCallback((data: Record<string, unknown>) => {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
  }, []);
}
