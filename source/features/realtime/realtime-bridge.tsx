"use client";

import { useEffect } from "react";
import { playMessageSound } from "@/features/messages/notification-sound";
import { useUserSocket } from "./user-socket";

/**
 * Keeps the app-wide user socket open for the signed-in customer (mounted once in app/layout.tsx).
 * The events reach the pages as window events `ws:{action}`; see features/realtime/user-socket.ts.
 */
export function RealtimeBridge() {
  useUserSocket();

  useEffect(() => {
    // A staff answer makes the same sound as a chat message; the sender's own echo stays silent
    const onSupport = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail as { message?: { author_type?: unknown } } | null : null;
      if (detail?.message?.author_type !== "customer") playMessageSound("incoming","support");
    };
    const onNotification = () => playMessageSound("incoming","system");
    window.addEventListener("ws:support-message", onSupport);
    window.addEventListener("ws:system-notification", onNotification);
    return () => {
      window.removeEventListener("ws:support-message", onSupport);
      window.removeEventListener("ws:system-notification", onNotification);
    };
  }, []);

  return null;
}
