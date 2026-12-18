"use client";

import { useCallback, useEffect, useRef } from "react";
import { connectMessageSocket } from "@/features/realtime/message-socket";

/** Events of the chat websocket server (message-server.axtar.az, channel ChatMeta) */
export type ChatSocketEvent = {
  action?: string;
  first_name?: string;
  last_name?: string;
  user_id?: number;
  meta_id?: number;
  [key: string]: unknown;
};

export function useChatSocket(userId: number | undefined, metaId: number | null, onEvent: (event: ChatSocketEvent) => void) {
  const socketRef = useRef<ReturnType<typeof connectMessageSocket> | null>(null);
  const handler = useRef(onEvent);
  useEffect(() => { handler.current = onEvent; }, [onEvent]);

  useEffect(() => {
    if (!userId || !metaId) return;
    const socket = connectMessageSocket({
      userId, channel: { kind: "ChatMeta", id: metaId }, onEvent: event => handler.current(event),
    });
    socketRef.current = socket;
    return () => {
      socketRef.current = null;
      socket.close();
    };
  }, [userId, metaId]);

  return useCallback((data: Record<string, unknown>) => socketRef.current?.send(data), []);
}
