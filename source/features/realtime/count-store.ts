"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "@/features/auth/session";
import { userSocketConnected } from "./user-socket";

type Snapshot = { user: number; count: number };
const empty: Snapshot = { user: 0, count: 0 };

/**
 * Unread counter shared by every component that shows it (one polling loop however many subscribers).
 * It refreshes at once on the given window events; the timer is only a fallback and runs much slower
 * while the user socket is connected.
 */
export function createCountStore(load: (signal: AbortSignal) => Promise<number>, events: readonly string[]) {
  let snapshot = empty;
  const listeners = new Set<() => void>();
  let users = 0;
  let activeUser = 0;
  let stop: (() => void) | undefined;

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  function set(next: Snapshot) {
    if (snapshot.user === next.user && snapshot.count === next.count) return;
    snapshot = next;
    listeners.forEach(listener => listener());
  }

  function start(id: number) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let again = false;

    async function refresh() {
      if (controller.signal.aborted) return;
      if (running) { again = true; return; }
      clearTimeout(timer);
      running = true;
      try {
        const count = await load(controller.signal);
        if (!controller.signal.aborted && Number.isInteger(count) && count >= 0) set({ user: id, count });
      } catch {
        // Keep the last confirmed count and retry on the next poll.
      } finally {
        running = false;
        if (!controller.signal.aborted) {
          if (again) { again = false; void refresh(); }
          else timer = setTimeout(refresh, userSocketConnected() ? 120000 : document.hidden ? 60000 : 15000);
        }
      }
    }

    const onRefresh = () => { void refresh(); };
    const names = [...events, "focus", "user-socket-status"];
    void refresh();
    names.forEach(name => window.addEventListener(name, onRefresh));
    document.addEventListener("visibilitychange", onRefresh);
    return () => {
      controller.abort();
      clearTimeout(timer);
      names.forEach(name => window.removeEventListener(name, onRefresh));
      document.removeEventListener("visibilitychange", onRefresh);
    };
  }

  function acquire(id: number) {
    if (activeUser !== id) {
      stop?.();
      activeUser = id;
      stop = start(id);
    }
    users++;
    return () => {
      users--;
      // Released on the next task so a remount of the same user keeps the running loop
      setTimeout(() => {
        if (users > 0 || activeUser !== id) return;
        stop?.();
        stop = undefined;
        activeUser = 0;
      }, 0);
    };
  }

  /** Unread count of the signed-in customer (0 when signed out) */
  function useCount() {
    const { customer } = useSession();
    const userId = customer?.id;
    const current = useSyncExternalStore(subscribe, () => snapshot, () => empty);
    useEffect(() => {
      if (!userId) return;
      return acquire(userId);
    }, [userId]);
    return current.user === userId ? current.count : 0;
  }

  return { useCount };
}
