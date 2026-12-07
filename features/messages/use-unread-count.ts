"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "@/features/auth/session";
import { messagesApi } from "./api";
import { playMessageSound, unlockMessageSound } from "./notification-sound";
import { userSocketConnected } from "@/features/realtime/user-socket";

const empty = { user: 0, count: 0 };
let unreadSnapshot = empty;
const subscribers = new Set<() => void>();

function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}

export function useUnreadCountSnapshot(userId?: number) {
  const snapshot = useSyncExternalStore(subscribe, () => unreadSnapshot, () => empty);
  return snapshot.user === userId ? snapshot.count : 0;
}

export function useUnreadCount() {
  const { customer } = useSession();
  const userId = customer?.id;
  const unreadCount = useUnreadCountSnapshot(userId);

  useEffect(() => {
    if (!userId) return;
    const id = userId;

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let running = false;
    let previous: number | undefined;

    async function refresh() {
      if (running || controller.signal.aborted) return;
      clearTimeout(timer);
      running = true;
      try {
        const result = await messagesApi("/unread-count", { signal: controller.signal });
        const count = Number(result.data?.unreadCount);
        if (controller.signal.aborted || !Number.isInteger(count) || count < 0) return;

        const increased = previous !== undefined && count > previous;
        previous = count;
        if (unreadSnapshot.user !== id || unreadSnapshot.count !== count) {
          unreadSnapshot = { user: id, count };
          subscribers.forEach(listener => listener());
        }
        if (increased) {
          playMessageSound();
          window.dispatchEvent(new Event("incoming-message"));
        }
      } catch {
        // Keep the last confirmed count and retry on the next poll.
      } finally {
        running = false;
        // The user socket (features/realtime) refreshes the count on every event: polling is then only a slow fallback
        if (!controller.signal.aborted) timer = setTimeout(refresh, userSocketConnected() ? 60000 : document.hidden ? 20000 : 5000);
      }
    }

    const onRefresh = () => { void refresh(); };
    void refresh();
    window.addEventListener("click", unlockMessageSound);
    window.addEventListener("keydown", unlockMessageSound);
    window.addEventListener("focus", onRefresh);
    window.addEventListener("messages-updated", onRefresh);
    window.addEventListener("user-socket-status", onRefresh);
    document.addEventListener("visibilitychange", onRefresh);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("click", unlockMessageSound);
      window.removeEventListener("keydown", unlockMessageSound);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("messages-updated", onRefresh);
      window.removeEventListener("user-socket-status", onRefresh);
      document.removeEventListener("visibilitychange", onRefresh);
    };
  }, [userId]);

  return unreadCount;
}
